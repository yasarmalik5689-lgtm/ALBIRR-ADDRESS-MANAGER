from django.contrib import admin

from .models import CourierShipment, DispatchSelection, School


@admin.register(School)
class SchoolAdmin(admin.ModelAdmin):
    list_display = ('affiliation_no', 'name', 'affiliation_type', 'district', 'state_region', 'phone_primary', 'status')
    list_filter = ('status', 'affiliation_type', 'state_region', 'district')
    search_fields = ('affiliation_no', 'name', 'excel_name', 'address', 'phone_primary', 'phone_secondary')


@admin.register(DispatchSelection)
class DispatchSelectionAdmin(admin.ModelAdmin):
    list_display = ('school', 'sort_order', 'added_at')
    ordering = ('sort_order', 'added_at')


@admin.register(CourierShipment)
class CourierShipmentAdmin(admin.ModelAdmin):
    list_display = ('recipient_name', 'courier_partner', 'tracking_number', 'dispatch_status', 'sent_date')
    list_filter = ('dispatch_status', 'courier_partner')
    search_fields = ('recipient_name', 'tracking_number', 'affiliation_no', 'district')
