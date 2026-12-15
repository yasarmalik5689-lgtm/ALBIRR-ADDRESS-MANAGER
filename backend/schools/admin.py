from django.contrib import admin

from .models import DispatchSelection, School


@admin.register(School)
class SchoolAdmin(admin.ModelAdmin):
    list_display = ('affiliation_no', 'name', 'affiliation_type', 'district', 'state_region', 'phone_primary', 'status')
    list_filter = ('status', 'affiliation_type', 'state_region', 'district')
    search_fields = ('affiliation_no', 'name', 'excel_name', 'address', 'phone_primary', 'phone_secondary')


@admin.register(DispatchSelection)
class DispatchSelectionAdmin(admin.ModelAdmin):
    list_display = ('school', 'sort_order', 'added_at')
    ordering = ('sort_order', 'added_at')
