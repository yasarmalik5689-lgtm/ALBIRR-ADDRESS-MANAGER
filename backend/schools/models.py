from django.db import models
from django.db.models import Q


class School(models.Model):
    """Master record for an Albirr school or affiliated institution."""

    STATUS_ACTIVE = 'Active'
    STATUS_INACTIVE = 'Inactive'
    STATUS_TEST = 'Test'
    STATUS_CHOICES = [
        (STATUS_ACTIVE, 'Active'),
        (STATUS_INACTIVE, 'Inactive'),
        (STATUS_TEST, 'Test'),
    ]

    affiliation_no = models.CharField(max_length=64, db_index=True)
    name = models.CharField(max_length=255, db_index=True)
    excel_name = models.CharField(max_length=255, blank=True, default='')
    affiliation_type = models.CharField(max_length=50, db_index=True, default='Pre-Primary')
    district = models.CharField(max_length=100, db_index=True, blank=True, default='')
    state_region = models.CharField(max_length=100, db_index=True, default='Kerala')
    place = models.CharField(max_length=150, blank=True, default='')
    post_office = models.CharField(max_length=150, blank=True, default='')
    pin_code = models.CharField(max_length=16, blank=True, default='', db_index=True)
    address = models.TextField(blank=True, default='')
    phone_primary = models.CharField(max_length=32, blank=True, default='')
    phone_secondary = models.CharField(max_length=32, blank=True, default='')
    phone_old = models.CharField(max_length=32, blank=True, default='')
    email = models.CharField(max_length=150, blank=True, default='')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_ACTIVE, db_index=True)
    diary_section = models.CharField(max_length=50, blank=True, default='')
    verification_note = models.CharField(max_length=255, blank=True, default='')
    source_sl_no = models.IntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['district', 'name']
        constraints = [
            models.UniqueConstraint(
                fields=['affiliation_no', 'affiliation_type'],
                name='unique_affiliation_per_type',
            )
        ]

    def __str__(self) -> str:
        return f"{self.affiliation_no} - {self.name}"

    @property
    def is_address_complete(self) -> bool:
        """Return True if the school has a meaningful delivery address."""
        cleaned = (self.address or '').strip()
        return len(cleaned) >= 6


class ManualAddress(models.Model):
    """Persistent saved address created through manual address entry."""

    name = models.CharField(max_length=255, db_index=True)
    address = models.TextField(blank=True, default='')
    district = models.CharField(max_length=100, blank=True, default='', db_index=True)
    state_region = models.CharField(max_length=100, blank=True, default='Kerala')
    pin_code = models.CharField(max_length=16, blank=True, default='', db_index=True)
    phone_primary = models.CharField(max_length=32, blank=True, default='')
    phone_secondary = models.CharField(max_length=32, blank=True, default='')
    notes = models.CharField(max_length=255, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at', '-id']

    def __str__(self) -> str:
        return f"Manual: {self.name}"

    @property
    def is_address_complete(self) -> bool:
        """Return True if the manual entry has a meaningful delivery address."""
        return len((self.address or '').strip()) >= 6


class DispatchSelection(models.Model):
    """Active courier dispatch entry for a directory school or a manual typed address."""

    school = models.ForeignKey(
        School,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name='dispatch_selections',
    )
    manual_address = models.ForeignKey(
        ManualAddress,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='dispatch_selections',
    )
    is_manual = models.BooleanField(default=False)
    custom_name = models.CharField(max_length=255, blank=True, default='')
    custom_address = models.TextField(blank=True, default='')
    custom_district = models.CharField(max_length=100, blank=True, default='')
    custom_state_region = models.CharField(max_length=100, blank=True, default='')
    custom_pin_code = models.CharField(max_length=16, blank=True, default='')
    custom_phone_primary = models.CharField(max_length=32, blank=True, default='')
    custom_phone_secondary = models.CharField(max_length=32, blank=True, default='')
    notes = models.CharField(max_length=255, blank=True, default='')
    sort_order = models.IntegerField(default=0)
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['sort_order', 'added_at']
        constraints = [
            models.UniqueConstraint(
                fields=['school'],
                condition=Q(school__isnull=False),
                name='unique_dispatch_school',
            )
        ]

    def __str__(self) -> str:
        label = self.custom_name or (self.school.name if self.school else 'Manual Address')
        return f"Dispatch: {label}"


class CourierShipment(models.Model):
    """Courier dispatch log entry tracking sent parcels and consignment numbers."""

    STATUS_PACKED = 'Packed'
    STATUS_DISPATCHED = 'Dispatched'
    STATUS_IN_TRANSIT = 'In Transit'
    STATUS_DELIVERED = 'Delivered'
    STATUS_RETURNED = 'Returned'
    STATUS_CHOICES = [
        (STATUS_PACKED, 'Packed'),
        (STATUS_DISPATCHED, 'Dispatched'),
        (STATUS_IN_TRANSIT, 'In Transit'),
        (STATUS_DELIVERED, 'Delivered'),
        (STATUS_RETURNED, 'Returned'),
    ]

    school = models.ForeignKey(
        School,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='shipments',
    )
    recipient_name = models.CharField(max_length=255, db_index=True)
    affiliation_no = models.CharField(max_length=64, blank=True, default='')
    district = models.CharField(max_length=100, blank=True, default='', db_index=True)
    state_region = models.CharField(max_length=100, blank=True, default='')
    phone = models.CharField(max_length=64, blank=True, default='')
    courier_partner = models.CharField(max_length=100, blank=True, default='India Post')
    tracking_number = models.CharField(max_length=100, blank=True, default='', db_index=True)
    dispatch_status = models.CharField(
        max_length=30,
        choices=STATUS_CHOICES,
        default=STATUS_DISPATCHED,
        db_index=True,
    )
    sent_date = models.DateField(null=True, blank=True)
    package_contents = models.CharField(max_length=255, blank=True, default='')
    notes = models.CharField(max_length=255, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-sent_date', '-created_at']

    def __str__(self) -> str:
        return f"{self.recipient_name} ({self.tracking_number or self.dispatch_status})"
