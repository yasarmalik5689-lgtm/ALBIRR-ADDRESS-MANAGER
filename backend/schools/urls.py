from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    CourierShipmentViewSet,
    ExcelImportView,
    ManualAddressViewSet,
    ManualSelectionCreateView,
    SchoolViewSet,
    SelectionDetailView,
    SelectionListView,
    dashboard_summary,
)

router = DefaultRouter()
router.register(r'schools', SchoolViewSet, basename='school')
router.register(r'manual-addresses', ManualAddressViewSet, basename='manual-address')
router.register(r'shipments', CourierShipmentViewSet, basename='shipment')

urlpatterns = [
    path('dashboard/', dashboard_summary, name='dashboard-summary'),
    path('selections/', SelectionListView.as_view(), name='selection-list'),
    path('selections/manual/', ManualSelectionCreateView.as_view(), name='selection-manual-create'),
    path('selections/<int:pk>/', SelectionDetailView.as_view(), name='selection-detail'),
    path('import/', ExcelImportView.as_view(), name='excel-import'),
    path('', include(router.urls)),
]
