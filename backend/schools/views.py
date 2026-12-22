from datetime import date

from django.db.models import Count, Max, Q
from django.db.models.functions import Length
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import CourierShipment, DispatchSelection, ManualAddress, School
from .serializers import (
    CourierShipmentSerializer,
    DispatchSelectionSerializer,
    ManualAddressSerializer,
    SchoolSerializer,
)
from .services.importer import parse_uploaded_table, upsert_school_rows
from .services.normalization import extract_pin_code, normalize_district_and_region


def _apply_school_filters(queryset, params):
    """Apply search and facet filters from query parameters."""
    status_filter = (params.get('status') or School.STATUS_ACTIVE).strip()
    if status_filter and status_filter.lower() != 'all':
        queryset = queryset.filter(status__iexact=status_filter)

    q = (params.get('q') or '').strip()
    if q:
        queryset = queryset.filter(
            Q(name__icontains=q)
            | Q(excel_name__icontains=q)
            | Q(affiliation_no__icontains=q)
            | Q(district__icontains=q)
            | Q(state_region__icontains=q)
            | Q(address__icontains=q)
            | Q(pin_code__icontains=q)
            | Q(phone_primary__icontains=q)
            | Q(phone_secondary__icontains=q)
            | Q(phone_old__icontains=q)
        )

    district = (params.get('district') or '').strip()
    if district and district.lower() != 'all':
        queryset = queryset.filter(district__iexact=district)

    state_region = (params.get('state_region') or '').strip()
    if state_region and state_region.lower() != 'all':
        queryset = queryset.filter(state_region__iexact=state_region)

    affiliation_type = (params.get('affiliation_type') or '').strip()
    if affiliation_type and affiliation_type.lower() != 'all':
        queryset = queryset.filter(affiliation_type__iexact=affiliation_type)

    address_status = (params.get('address_status') or '').strip().lower()
    if address_status == 'incomplete':
        queryset = queryset.annotate(addr_len=Length('address')).filter(
            Q(address='') | Q(addr_len__lt=6)
        )
    elif address_status == 'complete':
        queryset = queryset.annotate(addr_len=Length('address')).filter(addr_len__gte=6)

    return queryset


class SchoolViewSet(viewsets.ModelViewSet):
    """CRUD and search/filter endpoints for Albirr schools."""

    serializer_class = SchoolSerializer
    queryset = School.objects.all()

    def get_queryset(self):
        return _apply_school_filters(School.objects.all(), self.request.query_params)

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx['selected_ids'] = set(
            DispatchSelection.objects.filter(school_id__isnull=False).values_list('school_id', flat=True)
        )
        return ctx

    def perform_create(self, serializer):
        data = serializer.validated_data
        district, state_region = normalize_district_and_region(
            data.get('district', ''),
            data.get('affiliation_no', ''),
        )
        pin = data.get('pin_code') or extract_pin_code(data.get('address', ''))
        serializer.save(
            district=district,
            state_region=data.get('state_region') or state_region,
            pin_code=pin,
        )

    def perform_update(self, serializer):
        data = serializer.validated_data
        kwargs = {}
        if 'district' in data:
            district, state_region = normalize_district_and_region(
                data['district'],
                data.get('affiliation_no', serializer.instance.affiliation_no),
            )
            kwargs['district'] = district
            if not data.get('state_region'):
                kwargs['state_region'] = state_region
        if 'address' in data and not data.get('pin_code'):
            extracted = extract_pin_code(data['address'])
            if extracted:
                kwargs['pin_code'] = extracted
        serializer.save(**kwargs)

    @action(detail=False, methods=['get'], url_path='matching-ids')
    def matching_ids(self, request):
        ids = list(self.get_queryset().values_list('id', flat=True))
        return Response({'ids': ids, 'count': len(ids)})


@api_view(['GET'])
def dashboard_summary(request):
    """Return KPI stats, district/affiliation breakdowns, and filter metadata."""
    active_qs = School.objects.filter(status=School.STATUS_ACTIVE)
    incomplete_qs = active_qs.annotate(addr_len=Length('address')).filter(
        Q(address='') | Q(addr_len__lt=6)
    )

    by_type = list(
        active_qs.values('affiliation_type')
        .annotate(count=Count('id'))
        .order_by('-count', 'affiliation_type')
    )
    by_district = list(
        active_qs.values('district', 'state_region')
        .annotate(count=Count('id'))
        .order_by('-count', 'district')
    )
    by_region = list(
        active_qs.values('state_region')
        .annotate(count=Count('id'))
        .order_by('-count', 'state_region')
    )

    recent_schools = SchoolSerializer(
        active_qs.order_by('-updated_at', '-id')[:8],
        many=True,
        context={
            'selected_ids': set(
                DispatchSelection.objects.filter(school_id__isnull=False).values_list('school_id', flat=True)
            )
        },
    ).data

    all_schools = School.objects.exclude(status=School.STATUS_TEST)
    filters = {
        'districts': sorted(set(all_schools.values_list('district', flat=True)) - {''}),
        'states': sorted(set(all_schools.values_list('state_region', flat=True)) - {''}),
        'affiliation_types': sorted(set(all_schools.values_list('affiliation_type', flat=True)) - {''}),
        'manual_districts': sorted(
            set(ManualAddress.objects.values_list('district', flat=True)) - {''}
        ),
    }

    return Response({
        'totals': {
            'active_schools': active_qs.count(),
            'inactive_schools': School.objects.filter(status=School.STATUS_INACTIVE).count(),
            'test_schools': School.objects.filter(status=School.STATUS_TEST).count(),
            'incomplete_addresses': incomplete_qs.count(),
            'selected_for_courier': DispatchSelection.objects.count(),
            'manual_addresses': ManualAddress.objects.count(),
            'districts_covered': active_qs.values('district').distinct().count(),
            'regions_covered': active_qs.values('state_region').distinct().count(),
        },
        'by_type': by_type,
        'by_district': by_district,
        'by_region': by_region,
        'recent_schools': recent_schools,
        'filters': filters,
    })


def _upsert_manual_address(
    *,
    name,
    address,
    district='',
    state_region='Kerala',
    pin_code='',
    phone_primary='',
    phone_secondary='',
    notes='',
):
    """Save a manual address record or update an existing matching entry."""
    clean_name = (name or '').strip() or 'Recipient'
    clean_address = (address or '').strip()
    clean_pin = (pin_code or '').strip() or (extract_pin_code(clean_address) if clean_address else '')
    clean_district = (district or '').strip().upper()
    clean_state = (state_region or '').strip() or 'Kerala'
    clean_p1 = (phone_primary or '').strip()
    clean_p2 = (phone_secondary or '').strip()
    clean_notes = (notes or '').strip()

    existing = ManualAddress.objects.filter(
        name__iexact=clean_name,
        address__iexact=clean_address,
    ).first()

    if existing:
        if clean_district:
            existing.district = clean_district
        if clean_state:
            existing.state_region = clean_state
        if clean_pin:
            existing.pin_code = clean_pin
        if clean_p1:
            existing.phone_primary = clean_p1
        if clean_p2:
            existing.phone_secondary = clean_p2
        if clean_notes:
            existing.notes = clean_notes
        existing.save()
        return existing

    return ManualAddress.objects.create(
        name=clean_name,
        address=clean_address,
        district=clean_district,
        state_region=clean_state,
        pin_code=clean_pin,
        phone_primary=clean_p1,
        phone_secondary=clean_p2,
        notes=clean_notes,
    )


class ManualAddressViewSet(viewsets.ModelViewSet):
    """CRUD and search endpoints for saved addresses created manually."""

    serializer_class = ManualAddressSerializer
    queryset = ManualAddress.objects.all()

    def get_queryset(self):
        qs = ManualAddress.objects.all()
        q = (self.request.query_params.get('q') or '').strip()
        if q:
            qs = qs.filter(
                Q(name__icontains=q)
                | Q(address__icontains=q)
                | Q(district__icontains=q)
                | Q(state_region__icontains=q)
                | Q(pin_code__icontains=q)
                | Q(phone_primary__icontains=q)
                | Q(phone_secondary__icontains=q)
                | Q(notes__icontains=q)
            )
        district = (self.request.query_params.get('district') or '').strip()
        if district and district.lower() != 'all':
            qs = qs.filter(district__iexact=district)
        return qs

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx['selected_manual_ids'] = set(
            DispatchSelection.objects.filter(manual_address_id__isnull=False).values_list(
                'manual_address_id', flat=True
            )
        )
        return ctx

    def perform_create(self, serializer):
        data = serializer.validated_data
        pin = (data.get('pin_code') or '').strip() or extract_pin_code(data.get('address', ''))
        serializer.save(
            district=(data.get('district') or '').strip().upper(),
            state_region=(data.get('state_region') or '').strip() or 'Kerala',
            pin_code=pin,
        )

    def perform_update(self, serializer):
        data = serializer.validated_data
        kwargs = {}
        if 'district' in data:
            kwargs['district'] = (data.get('district') or '').strip().upper()
        if 'address' in data and not (data.get('pin_code') or '').strip():
            extracted = extract_pin_code(data['address'])
            if extracted:
                kwargs['pin_code'] = extracted
        serializer.save(**kwargs)


class SelectionListView(APIView):
    """Manage the active courier dispatch selection queue."""

    def _serialize_all(self):
        selections = DispatchSelection.objects.select_related('school', 'manual_address').all()
        selected_ids = {s.school_id for s in selections if s.school_id is not None}
        data = DispatchSelectionSerializer(
            selections,
            many=True,
            context={'selected_ids': selected_ids},
        ).data
        return data

    def get(self, request):
        data = self._serialize_all()
        return Response({'items': data, 'count': len(data)})

    def post(self, request):
        school_ids = request.data.get('school_ids')
        if school_ids is None and request.data.get('school_id') is not None:
            school_ids = [request.data.get('school_id')]

        manual_address_ids = request.data.get('manual_address_ids')
        if manual_address_ids is None and request.data.get('manual_address_id') is not None:
            manual_address_ids = [request.data.get('manual_address_id')]

        has_schools = isinstance(school_ids, list) and len(school_ids) > 0
        has_manuals = isinstance(manual_address_ids, list) and len(manual_address_ids) > 0
        if not has_schools and not has_manuals:
            return Response(
                {'detail': 'Provide a non-empty list of school_ids or manual_address_ids.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        max_order = DispatchSelection.objects.aggregate(m=Max('sort_order'))['m'] or 0
        to_create = []
        offset = 0

        if has_schools:
            existing_schools = set(
                DispatchSelection.objects.filter(school_id__isnull=False).values_list('school_id', flat=True)
            )
            valid_school_ids = list(
                School.objects.filter(id__in=school_ids).values_list('id', flat=True)
            )
            for sid in valid_school_ids:
                if sid not in existing_schools:
                    offset += 1
                    to_create.append(DispatchSelection(school_id=sid, sort_order=max_order + offset))
                    existing_schools.add(sid)

        if has_manuals:
            existing_manuals = set(
                DispatchSelection.objects.filter(manual_address_id__isnull=False).values_list(
                    'manual_address_id', flat=True
                )
            )
            valid_manuals = {
                m.id: m for m in ManualAddress.objects.filter(id__in=manual_address_ids)
            }
            for mid in manual_address_ids:
                m_obj = valid_manuals.get(mid)
                if m_obj and mid not in existing_manuals:
                    offset += 1
                    to_create.append(
                        DispatchSelection(
                            school=None,
                            manual_address=m_obj,
                            is_manual=True,
                            notes=m_obj.notes,
                            sort_order=max_order + offset,
                        )
                    )
                    existing_manuals.add(mid)

        if to_create:
            DispatchSelection.objects.bulk_create(to_create)

        data = self._serialize_all()
        return Response({'items': data, 'count': len(data), 'added': len(to_create)})

    def delete(self, request):
        school_ids = request.data.get('school_ids') if isinstance(request.data, dict) else None
        manual_address_ids = (
            request.data.get('manual_address_ids') if isinstance(request.data, dict) else None
        )
        deleted = 0
        if isinstance(school_ids, list) and school_ids:
            d, _ = DispatchSelection.objects.filter(school_id__in=school_ids).delete()
            deleted += d
        if isinstance(manual_address_ids, list) and manual_address_ids:
            d, _ = DispatchSelection.objects.filter(
                manual_address_id__in=manual_address_ids
            ).delete()
            deleted += d
        if not (isinstance(school_ids, list) and school_ids) and not (
            isinstance(manual_address_ids, list) and manual_address_ids
        ):
            deleted, _ = DispatchSelection.objects.all().delete()

        data = self._serialize_all()
        return Response({'items': data, 'count': len(data), 'removed': deleted})


class ManualSelectionCreateView(APIView):
    """Create a manual typed courier address, save it permanently, and add it to the queue."""

    def post(self, request):
        name = (request.data.get('custom_name') or request.data.get('name') or '').strip()
        address = (request.data.get('custom_address') or request.data.get('address') or '').strip()
        if not name and not address:
            return Response(
                {'detail': 'Please enter at least a recipient name or address.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        pin_code = (request.data.get('custom_pin_code') or request.data.get('pin_code') or '').strip()
        if not pin_code and address:
            pin_code = extract_pin_code(address)

        district = (request.data.get('custom_district') or request.data.get('district') or '').strip()
        state_region = (
            request.data.get('custom_state_region') or request.data.get('state_region') or ''
        ).strip()
        phone_primary = (
            request.data.get('custom_phone_primary') or request.data.get('phone_primary') or ''
        ).strip()
        phone_secondary = (
            request.data.get('custom_phone_secondary') or request.data.get('phone_secondary') or ''
        ).strip()
        notes = (request.data.get('notes') or '').strip()

        saved_manual = _upsert_manual_address(
            name=name,
            address=address,
            district=district,
            state_region=state_region,
            pin_code=pin_code,
            phone_primary=phone_primary,
            phone_secondary=phone_secondary,
            notes=notes,
        )

        item = DispatchSelection.objects.filter(manual_address=saved_manual).first()
        if item:
            if notes:
                item.notes = notes
                item.save()
        else:
            max_order = DispatchSelection.objects.aggregate(m=Max('sort_order'))['m'] or 0
            item = DispatchSelection.objects.create(
                school=None,
                manual_address=saved_manual,
                is_manual=True,
                custom_name=saved_manual.name,
                custom_address=saved_manual.address,
                custom_district=saved_manual.district,
                custom_state_region=saved_manual.state_region,
                custom_pin_code=saved_manual.pin_code,
                custom_phone_primary=saved_manual.phone_primary,
                custom_phone_secondary=saved_manual.phone_secondary,
                notes=notes,
                sort_order=max_order + 1,
            )

        selected_ids = set(
            DispatchSelection.objects.filter(school_id__isnull=False).values_list('school_id', flat=True)
        )
        return Response(
            DispatchSelectionSerializer(item, context={'selected_ids': selected_ids}).data,
            status=status.HTTP_201_CREATED,
        )


class SelectionDetailView(APIView):
    """Update dispatch-specific overrides (or save back to master) or remove one item."""

    def patch(self, request, pk):
        try:
            selection = DispatchSelection.objects.select_related('school', 'manual_address').get(pk=pk)
        except DispatchSelection.DoesNotExist:
            return Response({'detail': 'Selection item not found.'}, status=status.HTTP_404_NOT_FOUND)

        editable_fields = [
            'custom_name',
            'custom_address',
            'custom_district',
            'custom_state_region',
            'custom_pin_code',
            'custom_phone_primary',
            'custom_phone_secondary',
            'notes',
            'sort_order',
        ]
        for field in editable_fields:
            if field in request.data:
                setattr(selection, field, request.data[field])

        save_to_master = bool(request.data.get('save_to_master'))
        if save_to_master and selection.school is not None:
            school = selection.school
            if selection.custom_name.strip():
                school.name = selection.custom_name.strip()
                selection.custom_name = ''
            if selection.custom_address.strip():
                school.address = selection.custom_address.strip()
                selection.custom_address = ''
            if selection.custom_district.strip():
                school.district = selection.custom_district.strip()
                selection.custom_district = ''
            if selection.custom_state_region.strip():
                school.state_region = selection.custom_state_region.strip()
                selection.custom_state_region = ''
            if selection.custom_pin_code.strip():
                school.pin_code = selection.custom_pin_code.strip()
                selection.custom_pin_code = ''
            elif school.address:
                extracted = extract_pin_code(school.address)
                if extracted:
                    school.pin_code = extracted
            if selection.custom_phone_primary.strip():
                school.phone_primary = selection.custom_phone_primary.strip()
                selection.custom_phone_primary = ''
            if selection.custom_phone_secondary.strip():
                school.phone_secondary = selection.custom_phone_secondary.strip()
                selection.custom_phone_secondary = ''
            school.save()
        elif save_to_master and selection.is_manual:
            manual = selection.manual_address
            if manual is None:
                manual = _upsert_manual_address(
                    name=selection.custom_name,
                    address=selection.custom_address,
                    district=selection.custom_district,
                    state_region=selection.custom_state_region,
                    pin_code=selection.custom_pin_code,
                    phone_primary=selection.custom_phone_primary,
                    phone_secondary=selection.custom_phone_secondary,
                    notes=selection.notes,
                )
                selection.manual_address = manual
            else:
                if selection.custom_name.strip():
                    manual.name = selection.custom_name.strip()
                if selection.custom_address.strip():
                    manual.address = selection.custom_address.strip()
                if selection.custom_district.strip():
                    manual.district = selection.custom_district.strip().upper()
                if selection.custom_state_region.strip():
                    manual.state_region = selection.custom_state_region.strip()
                if selection.custom_pin_code.strip():
                    manual.pin_code = selection.custom_pin_code.strip()
                elif manual.address:
                    extracted = extract_pin_code(manual.address)
                    if extracted:
                        manual.pin_code = extracted
                if selection.custom_phone_primary.strip():
                    manual.phone_primary = selection.custom_phone_primary.strip()
                if selection.custom_phone_secondary.strip():
                    manual.phone_secondary = selection.custom_phone_secondary.strip()
                manual.notes = selection.notes.strip()
                manual.save()
            selection.custom_name = ''
            selection.custom_address = ''
            selection.custom_district = ''
            selection.custom_state_region = ''
            selection.custom_pin_code = ''
            selection.custom_phone_primary = ''
            selection.custom_phone_secondary = ''

        selection.save()
        selected_ids = set(
            DispatchSelection.objects.filter(school_id__isnull=False).values_list('school_id', flat=True)
        )
        return Response(
            DispatchSelectionSerializer(selection, context={'selected_ids': selected_ids}).data
        )

    def delete(self, request, pk):
        deleted, _ = DispatchSelection.objects.filter(pk=pk).delete()
        if not deleted:
            return Response({'detail': 'Selection item not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(status=status.HTTP_204_NO_CONTENT)


class ExcelImportView(APIView):
    """Upload and parse an Excel (.xlsx) or CSV file for preview or database upsert."""

    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        upload = request.FILES.get('file')
        if not upload:
            return Response({'detail': 'No file uploaded.'}, status=status.HTTP_400_BAD_REQUEST)

        dry_run = str(request.data.get('dry_run', 'false')).lower() in ('1', 'true', 'yes')
        try:
            rows = parse_uploaded_table(upload.name, upload.read())
            result = upsert_school_rows(rows, dry_run=dry_run)
            result['total_rows'] = len(rows)
            result['dry_run'] = dry_run
            return Response(result)
        except ValueError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as exc:
            return Response({'detail': f'Import failed: {exc}'}, status=status.HTTP_400_BAD_REQUEST)


class CourierShipmentViewSet(viewsets.ModelViewSet):
    """Courier Portal CRUD and batch dispatch logging."""

    serializer_class = CourierShipmentSerializer
    queryset = CourierShipment.objects.all()

    def get_queryset(self):
        qs = CourierShipment.objects.all()
        q = (self.request.query_params.get('q') or '').strip()
        if q:
            qs = qs.filter(
                Q(recipient_name__icontains=q)
                | Q(tracking_number__icontains=q)
                | Q(affiliation_no__icontains=q)
                | Q(district__icontains=q)
                | Q(courier_partner__icontains=q)
                | Q(package_contents__icontains=q)
            )
        dispatch_status = (self.request.query_params.get('dispatch_status') or '').strip()
        if dispatch_status and dispatch_status.lower() != 'all':
            qs = qs.filter(dispatch_status__iexact=dispatch_status)
        partner = (self.request.query_params.get('courier_partner') or '').strip()
        if partner and partner.lower() != 'all':
            qs = qs.filter(courier_partner__iexact=partner)
        return qs

    @action(detail=False, methods=['post'], url_path='log-batch')
    def log_batch(self, request):
        selections = list(
            DispatchSelection.objects.select_related('school', 'manual_address').all()
        )
        custom_items = request.data.get('items')

        if not selections and not custom_items:
            return Response(
                {'detail': 'No selected addresses to log.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        courier_partner = (request.data.get('courier_partner') or 'India Post / Speed Post').strip()
        dispatch_status = (request.data.get('dispatch_status') or CourierShipment.STATUS_DISPATCHED).strip()
        sent_date = request.data.get('sent_date') or date.today().isoformat()
        default_contents = (request.data.get('package_contents') or '').strip()
        tracking_prefix = (request.data.get('tracking_number') or '').strip()

        overrides_by_sel_id = {}
        if isinstance(custom_items, list):
            for entry in custom_items:
                if isinstance(entry, dict) and entry.get('selection_id') is not None:
                    overrides_by_sel_id[entry['selection_id']] = entry

        created_items = []
        for sel in selections:
            ov = overrides_by_sel_id.get(sel.id, {})
            fallback = sel.school or sel.manual_address
            name = sel.custom_name.strip() or (fallback.name if fallback else 'Recipient')
            aff_no = 'MANUAL' if (sel.is_manual or not sel.school) else sel.school.affiliation_no
            district = sel.custom_district.strip() or (fallback.district if fallback else '')
            state_region = sel.custom_state_region.strip() or (fallback.state_region if fallback else '')
            phones = ' / '.join(
                p for p in [
                    sel.custom_phone_primary.strip() or (fallback.phone_primary if fallback else ''),
                    sel.custom_phone_secondary.strip() or (fallback.phone_secondary if fallback else ''),
                ] if p
            )
            item_contents = (ov.get('package_contents') if ov.get('package_contents') is not None else default_contents).strip()
            item_tracking = (ov.get('tracking_number') if ov.get('tracking_number') is not None else (tracking_prefix if len(selections) == 1 else '')).strip()
            item_notes = (ov.get('notes') if ov.get('notes') is not None else sel.notes).strip()
            item_status = (ov.get('dispatch_status') or dispatch_status).strip()
            item_partner = (ov.get('courier_partner') or courier_partner).strip()

            created_items.append(
                CourierShipment(
                    school=sel.school,
                    recipient_name=name[:255],
                    affiliation_no=aff_no[:64],
                    district=district[:100],
                    state_region=state_region[:100],
                    phone=phones[:64],
                    courier_partner=item_partner[:100],
                    tracking_number=item_tracking[:100],
                    dispatch_status=item_status[:30],
                    sent_date=sent_date,
                    package_contents=item_contents[:255],
                    notes=item_notes[:255],
                )
            )

        CourierShipment.objects.bulk_create(created_items)
        return Response({'created': len(created_items)}, status=status.HTTP_201_CREATED)
