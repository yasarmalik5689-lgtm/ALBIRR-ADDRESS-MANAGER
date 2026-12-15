import re

DISTRICT_ALIASES = {
    'MUSCUT': 'MUSCAT',
    'DAMAM': 'DAMMAM',
    'THUQUBA': 'THUQBA',
    'ABUDHABI': 'ABU DHABI',
    'TRIVANDRUM': 'THIRUVANANTHAPURAM',
}

KERALA_DISTRICTS = {
    'MALAPPURAM',
    'KOZHIKODE',
    'KANNUR',
    'KASARGODE',
    'PALAKKAD',
    'THRISSUR',
    'ERNAKULAM',
    'WAYANAD',
    'THIRUVANANTHAPURAM',
    'TRIVANDRUM',
    'ALAPPUZHA',
    'KOLLAM',
}

KARNATAKA_DISTRICTS = {
    'DAKSHINA KANNADA',
    'KODAGU',
    'UTTARA KANNADA (KARWAR)',
    'SHIVAMOGGA (SHIMOGA)',
    'HAVERI',
    'CHIKMANGALORE',
    'SOUTH KANARA',
}

STATE_BY_DISTRICT = {
    'MAHE': 'Puducherry',
    'PONDICHERRY': 'Puducherry',
    'ANDAMAN AND NICOBAR ISLANDS': 'Andaman & Nicobar',
    'SHARJAH': 'UAE',
    'ABU DHABI': 'UAE',
    'ABUDHABI': 'UAE',
    'DAMMAM': 'Saudi Arabia',
    'DAMAM': 'Saudi Arabia',
    'THUQBA': 'Saudi Arabia',
    'THUQUBA': 'Saudi Arabia',
    'MUSCAT': 'Oman',
    'MUSCUT': 'Oman',
    'SALALAH': 'Oman',
    'DOHA': 'Qatar',
}


def clean_text(value: str | None) -> str:
    """Normalize escaped CRLF sequences and trim excessive whitespace per line."""
    if not value:
        return ''
    text = value.replace('\\r\\n', '\n').replace('\r\n', '\n').replace('\r', '\n')
    lines = [re.sub(r'[ \t]+', ' ', line).strip() for line in text.split('\n')]
    non_empty = [line for line in lines if line]
    return '\n'.join(non_empty)


def clean_phone(value: str | None) -> str:
    """Normalize phone number while preserving leading zeros and + country prefixes."""
    if not value:
        return ''
    cleaned = value.strip().strip(',').strip()
    return cleaned


def extract_pin_code(address: str) -> str:
    """Extract a 6-digit Indian PIN code from an address string if present."""
    if not address:
        return ''
    # Match patterns like '670 521', '670521', 'Pin: 670 694'
    matches = re.findall(r'(?<!\d)(\d{3})\s?(\d{3})(?!\d)', address)
    for part1, part2 in matches:
        pin = f'{part1}{part2}'
        # Indian PIN codes start with 1-8; Kerala/Karnataka start with 5 or 6
        if pin[0] in '12345678':
            return pin
    return ''


def extract_email(address: str) -> str:
    """Extract an email address if embedded inside the raw address text."""
    if not address:
        return ''
    match = re.search(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', address)
    return match.group(0) if match else ''


def normalize_district_and_region(raw_district: str, affiliation_no: str = '') -> tuple[str, str]:
    """Return canonical (district, state_region) tuple."""
    upper = (raw_district or '').strip().upper()

    # Handle Mahe row misclassified as Andaman and Nicobar Islands in raw Excel
    if affiliation_no.upper().startswith('ABIPS26-PY') or 'MAHE' in upper:
        return 'MAHE', 'Puducherry'

    canonical = DISTRICT_ALIASES.get(upper, upper)
    if canonical in KERALA_DISTRICTS:
        return canonical, 'Kerala'
    if canonical in KARNATAKA_DISTRICTS:
        return canonical, 'Karnataka'
    if canonical in STATE_BY_DISTRICT:
        return canonical, STATE_BY_DISTRICT[canonical]
    return canonical or 'OTHER', 'Other'
