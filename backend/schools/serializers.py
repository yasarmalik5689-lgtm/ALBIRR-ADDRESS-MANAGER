from rest_framework import serializers

from .models import CourierShipment, DispatchSelection, School


class SchoolSerializer(serializers.ModelSerializer):
    is_address_complete = serializers.BooleanField(read_only=True)
    is_selected = serializers.SerializerMethodField()

    class Meta:
        model = School
        fields = [
            'id',
            'affiliation_no',
            'name',
            'excel_name',
            'affiliation_type',
            'district',
            'state_region',
            'place',
            'post_office',
            'pin_code',
            'address',
            'phone_primary',
            'phone_secondary',
            'phone_old',
            'email',
            'status',
            'diary_section',
            'verification_note',
            'source_sl_no',
            'is_address_complete',
            'is_selected',
            'created_at',
            'updated_at',
        ]

    def get_is_selected(self, obj: School) -> bool:
        selected_ids = self.context.get('selected_ids')
        if selected_ids is not None:
            return obj.id in selected_ids
        return obj.dispatch_selections.exists()


class DispatchSelectionSerializer(serializers.ModelSerializer):
    school = SchoolSerializer(read_only=True)
    effective_name = serializers.SerializerMethodField()
    effective_address = serializers.SerializerMethodField()
    effective_district = serializers.SerializerMethodField()
    effective_state_region = serializers.SerializerMethodField()
    effective_pin_code = serializers.SerializerMethodField()
    effective_phone_primary = serializers.SerializerMethodField()
    effective_phone_secondary = serializers.SerializerMethodField()
    effective_affiliation_no = serializers.SerializerMethodField()
    effective_affiliation_type = serializers.SerializerMethodField()

    class Meta:
        model = DispatchSelection
        fields = [
            'id',
            'school',
            'is_manual',
            'custom_name',
            'custom_address',
            'custom_district',
            'custom_state_region',
            'custom_pin_code',
            'custom_phone_primary',
            'custom_phone_secondary',
            'notes',
            'sort_order',
            'added_at',
            'effective_name',
            'effective_address',
            'effective_district',
            'effective_state_region',
            'effective_pin_code',
            'effective_phone_primary',
            'effective_phone_secondary',
            'effective_affiliation_no',
            'effective_affiliation_type',
        ]

    def get_effective_name(self, obj: DispatchSelection) -> str:
        return obj.custom_name.strip() or (obj.school.name if obj.school else '')

    def get_effective_address(self, obj: DispatchSelection) -> str:
        return obj.custom_address.strip() or (obj.school.address if obj.school else '')

    def get_effective_district(self, obj: DispatchSelection) -> str:
        return obj.custom_district.strip() or (obj.school.district if obj.school else '')

    def get_effective_state_region(self, obj: DispatchSelection) -> str:
        return obj.custom_state_region.strip() or (obj.school.state_region if obj.school else '')

    def get_effective_pin_code(self, obj: DispatchSelection) -> str:
        return obj.custom_pin_code.strip() or (obj.school.pin_code if obj.school else '')

    def get_effective_phone_primary(self, obj: DispatchSelection) -> str:
        return obj.custom_phone_primary.strip() or (obj.school.phone_primary if obj.school else '')

    def get_effective_phone_secondary(self, obj: DispatchSelection) -> str:
        return obj.custom_phone_secondary.strip() or (obj.school.phone_secondary if obj.school else '')

    def get_effective_affiliation_no(self, obj: DispatchSelection) -> str:
        if obj.is_manual or not obj.school:
            return 'MANUAL'
        return obj.school.affiliation_no

    def get_effective_affiliation_type(self, obj: DispatchSelection) -> str:
        if obj.is_manual or not obj.school:
            return 'Manual Entry'
        return obj.school.affiliation_type


class CourierShipmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = CourierShipment
        fields = [
            'id',
            'school',
            'recipient_name',
            'affiliation_no',
            'district',
            'state_region',
            'phone',
            'courier_partner',
            'tracking_number',
            'dispatch_status',
            'sent_date',
            'package_contents',
            'notes',
            'created_at',
            'updated_at',
        ]
