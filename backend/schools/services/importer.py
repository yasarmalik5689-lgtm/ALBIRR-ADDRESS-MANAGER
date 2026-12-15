import csv
import io
from typing import Iterable

import openpyxl

from schools.models import School
from schools.services.normalization import (
    clean_phone,
    clean_text,
    extract_email,
    extract_pin_code,
    normalize_district_and_region,
)


def _norm_header(name: str) -> str:
    return (name or '').strip().lower()


def _pick(row: dict, *candidates: str) -> str:
    lowered = {_norm_header(k): v for k, v in row.items() if k is not None}
    for c in candidates:
        val = lowered.get(c.lower())
        if val is not None and str(val).strip() != '':
            return str(val).strip()
    return ''


def upsert_school_rows(rows: Iterable[dict], dry_run: bool = False) -> dict:
    """Validate and upsert normalized school dictionaries into the database."""
    created = 0
    updated = 0
    skipped = 0
    errors: list[dict] = []
    preview: list[dict] = []

    for idx, raw in enumerate(rows, start=1):
        excel_name = _pick(raw, 'School Name (Excel)', 'excel_name', 'School Name', 'name')
        diary_name = _pick(raw, 'School Name (2027 Diary PDF)', 'diary_name', 'name')
        display_name = diary_name or excel_name

        if not display_name:
            skipped += 1
            continue

        raw_aff_no = _pick(raw, 'Affiliation No', 'affiliation_no', 'School ID', 'school_code')
        sl_no_str = _pick(raw, 'Sl. No.', 'sl_no', 'source_sl_no')
        sl_no = int(sl_no_str) if sl_no_str.isdigit() else None

        if not raw_aff_no:
            raw_aff_no = f'UNASSIGNED-{sl_no or idx}'

        verification_note = _pick(raw, 'Verification Note', 'verification_note')
        raw_status = _pick(raw, 'Status', 'status')
        if 'Test/Demo' in verification_note:
            status = School.STATUS_TEST
        elif raw_status.lower() == 'inactive':
            status = School.STATUS_INACTIVE
        elif raw_status.lower() == 'test':
            status = School.STATUS_TEST
        else:
            status = School.STATUS_ACTIVE

        raw_district = _pick(raw, 'District', 'District / Zone', 'district')
        district, state_region = normalize_district_and_region(raw_district, raw_aff_no)
        explicit_state = _pick(raw, 'State', 'State / Region', 'state_region')
        if explicit_state:
            state_region = explicit_state

        raw_address = _pick(raw, 'Address', 'Full Address', 'address')
        address = clean_text(raw_address)
        pin_code = _pick(raw, 'PIN Code', 'Pin Code', 'pin_code') or extract_pin_code(address)
        email = _pick(raw, 'Email', 'email') or extract_email(address)

        affiliation_type = _pick(
            raw,
            'Affiliation Type',
            'Category / Section',
            'School Type',
            'affiliation_type',
        ) or 'Pre-Primary'

        phone_primary = clean_phone(_pick(raw, 'New Phone 1 (Primary)', 'phone_primary', 'Primary Phone', 'Contact Number'))
        phone_secondary = clean_phone(_pick(raw, 'New Phone 2 (Secondary)', 'phone_secondary', 'Secondary Phone'))
        phone_old = clean_phone(_pick(raw, 'Old Phone No', 'phone_old'))
        diary_section = _pick(raw, 'Diary PDF Section', 'Category / Section', 'diary_section')

        payload = {
            'name': display_name[:255],
            'excel_name': (excel_name or display_name)[:255],
            'affiliation_type': affiliation_type[:50],
            'district': district[:100],
            'state_region': state_region[:100],
            'place': _pick(raw, 'Place', 'place')[:150],
            'post_office': _pick(raw, 'Post Office', 'post_office')[:150],
            'pin_code': pin_code[:16],
            'address': address,
            'phone_primary': phone_primary[:32],
            'phone_secondary': phone_secondary[:32],
            'phone_old': phone_old[:32],
            'email': email[:150],
            'status': status,
            'diary_section': diary_section[:50],
            'verification_note': verification_note[:255],
            'source_sl_no': sl_no,
        }

        if len(preview) < 15:
            preview.append({'affiliation_no': raw_aff_no, **payload})

        if dry_run:
            exists = School.objects.filter(
                affiliation_no=raw_aff_no,
                affiliation_type=affiliation_type[:50],
            ).exists()
            if exists:
                updated += 1
            else:
                created += 1
            continue

        try:
            _, was_created = School.objects.update_or_create(
                affiliation_no=raw_aff_no,
                affiliation_type=affiliation_type[:50],
                defaults=payload,
            )
            if was_created:
                created += 1
            else:
                updated += 1
        except Exception as exc:
            errors.append({'row': idx, 'affiliation_no': raw_aff_no, 'error': str(exc)})

    return {
        'created': created,
        'updated': updated,
        'skipped': skipped,
        'errors': errors,
        'preview': preview,
    }


def parse_uploaded_table(filename: str, content_bytes: bytes) -> list[dict]:
    """Parse an uploaded .csv or .xlsx file into a list of row dictionaries."""
    lower = filename.lower()
    if lower.endswith('.csv'):
        text = content_bytes.decode('utf-8-sig', errors='replace')
        lines = text.splitlines()
        # Skip leading title/metadata lines until the real header row
        header_idx = 0
        for i, line in enumerate(lines[:15]):
            if 'School Name' in line or 'Affiliation' in line or 'District' in line:
                if ',' in line:
                    header_idx = i
                    break
        reader = csv.DictReader(io.StringIO('\n'.join(lines[header_idx:])))
        return list(reader)

    if lower.endswith('.xlsx'):
        wb = openpyxl.load_workbook(io.BytesIO(content_bytes), data_only=True)
        ws = wb.active
        all_rows = list(ws.iter_rows(values_only=True))
        if not all_rows:
            return []
        header_idx = 0
        for i, row in enumerate(all_rows[:15]):
            joined = ' '.join(str(c or '') for c in row)
            if 'School Name' in joined or 'Affiliation' in joined or 'District' in joined:
                header_idx = i
                break
        headers = [str(c).strip() if c is not None else '' for c in all_rows[header_idx]]
        records = []
        for row in all_rows[header_idx + 1:]:
            if not any(cell is not None and str(cell).strip() != '' for cell in row):
                continue
            rec = {}
            for col_name, cell in zip(headers, row):
                if col_name:
                    rec[col_name] = '' if cell is None else str(cell).strip()
            records.append(rec)
        return records

    raise ValueError('Unsupported file format. Please upload a .csv or .xlsx file.')
