from django.test import TestCase
from rest_framework.test import APIClient

from .models import DispatchSelection, ManualAddress, School
from .services.normalization import clean_text, extract_pin_code, normalize_district_and_region


class NormalizationTests(TestCase):
    def test_extract_pin_and_clean_text(self):
        raw = r'MURSHIDUL ANAM\r\nKARIVALLUR (PO)\r\nKANNUR-670 521'
        cleaned = clean_text(raw)
        self.assertEqual(cleaned, 'MURSHIDUL ANAM\nKARIVALLUR (PO)\nKANNUR-670 521')
        self.assertEqual(extract_pin_code(cleaned), '670521')

    def test_mahe_district_override(self):
        district, region = normalize_district_and_region('Andaman and Nicobar Islands', 'ABIPS26-PY0323')
        self.assertEqual(district, 'MAHE')
        self.assertEqual(region, 'Puducherry')


class ApiEndpointsTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.s1 = School.objects.create(
            affiliation_no='ABIPS23-130278',
            name='Murshidul Anam Albirr School, Karivallur',
            excel_name='MURSHIDUL ANAM ALBIRR SCHOOL KARIVALLUR',
            affiliation_type='Pre-Primary',
            district='KANNUR',
            state_region='Kerala',
            address='MURSHIDUL ANAM ALBIRR SCHOOL\nKARIVALLUR (PO)\nKANNUR-670521',
            pin_code='670521',
            phone_primary='9495235739',
            phone_secondary='9747404129',
            status=School.STATUS_ACTIVE,
        )
        self.s2 = School.objects.create(
            affiliation_no='APS26-10-124',
            name='Swafwathul Quran Albirr Primary School, Tanur',
            affiliation_type='Primary',
            district='MALAPPURAM',
            state_region='Kerala',
            address='',
            status=School.STATUS_ACTIVE,
        )
        self.s3 = School.objects.create(
            affiliation_no='ABIPS18-100110',
            name='Inactive School',
            district='MALAPPURAM',
            state_region='Kerala',
            status=School.STATUS_INACTIVE,
        )

    def test_dashboard_summary(self):
        res = self.client.get('/api/dashboard/')
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data['totals']['active_schools'], 2)
        self.assertEqual(data['totals']['inactive_schools'], 1)
        self.assertEqual(data['totals']['incomplete_addresses'], 1)

    def test_school_search_and_filters(self):
        res = self.client.get('/api/schools/', {'q': 'Karivallur'})
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.json()), 1)
        self.assertEqual(res.json()[0]['affiliation_no'], 'ABIPS23-130278')

        res_inc = self.client.get('/api/schools/', {'address_status': 'incomplete'})
        self.assertEqual(len(res_inc.json()), 1)
        self.assertEqual(res_inc.json()[0]['id'], self.s2.id)

    def test_selection_bulk_add_override_and_save_to_master(self):
        res = self.client.post('/api/selections/', {'school_ids': [self.s1.id, self.s2.id]}, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()['count'], 2)

        sel2 = DispatchSelection.objects.get(school=self.s2)
        patch_res = self.client.patch(
            f'/api/selections/{sel2.id}/',
            {
                'custom_address': 'NEAR PUTHIYAPALLI\nTANUR PO\nMALAPPURAM - 676302',
                'custom_phone_primary': '9946070127',
                'save_to_master': True,
            },
            format='json',
        )
        self.assertEqual(patch_res.status_code, 200)
        self.s2.refresh_from_db()
        self.assertEqual(self.s2.pin_code, '676302')
        self.assertEqual(self.s2.phone_primary, '9946070127')

        del_res = self.client.delete('/api/selections/')
        self.assertEqual(del_res.status_code, 200)
        self.assertEqual(del_res.json()['count'], 0)

    def test_manual_address_entry(self):
        res = self.client.post(
            '/api/selections/manual/',
            {
                'custom_name': 'Al-Falah Book Depot',
                'custom_address': 'Mavoor Road\nCalicut - 673004',
                'custom_district': 'KOZHIKODE',
                'custom_state_region': 'Kerala',
                'custom_phone_primary': '9847001122',
                'notes': 'Urgent sample',
            },
            format='json',
        )
        self.assertEqual(res.status_code, 201)
        data = res.json()
        self.assertTrue(data['is_manual'])
        self.assertEqual(data['effective_pin_code'], '673004')
        self.assertEqual(data['effective_affiliation_no'], 'MANUAL')
        self.assertIsNotNone(data['manual_address_id'])

        # Manual address must be saved in ManualAddress and NOT pollute School list
        self.assertEqual(ManualAddress.objects.count(), 1)
        self.assertEqual(School.objects.count(), 3)

        # Clearing queue keeps the saved ManualAddress, and we can re-select it
        self.client.delete('/api/selections/')
        self.assertEqual(DispatchSelection.objects.count(), 0)
        list_res = self.client.get('/api/manual-addresses/', {'q': 'Al-Falah'})
        self.assertEqual(list_res.status_code, 200)
        self.assertEqual(len(list_res.json()), 1)
        mid = list_res.json()[0]['id']
        self.assertFalse(list_res.json()[0]['is_selected'])

        readd_res = self.client.post('/api/selections/', {'manual_address_ids': [mid]}, format='json')
        self.assertEqual(readd_res.status_code, 200)
        self.assertEqual(readd_res.json()['count'], 1)
        self.assertEqual(readd_res.json()['items'][0]['effective_name'], 'Al-Falah Book Depot')

        # Updating selection with save_to_master updates the saved ManualAddress
        sel_id = readd_res.json()['items'][0]['id']
        patch_res = self.client.patch(
            f'/api/selections/{sel_id}/',
            {'custom_phone_primary': '9895000000', 'save_to_master': True},
            format='json',
        )
        self.assertEqual(patch_res.status_code, 200)
        self.assertEqual(ManualAddress.objects.get(pk=mid).phone_primary, '9895000000')

    def test_courier_shipment_logging_and_tracking(self):
        self.client.post('/api/selections/', {'school_ids': [self.s1.id]}, format='json')
        res = self.client.post(
            '/api/shipments/log-batch/',
            {
                'courier_partner': 'DTDC',
                'dispatch_status': 'Dispatched',
                'package_contents': 'Diary 2027 Bundle',
                'tracking_number': 'D99887766',
            },
            format='json',
        )
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.json()['created'], 1)

        list_res = self.client.get('/api/shipments/', {'q': 'D99887766'})
        self.assertEqual(list_res.status_code, 200)
        self.assertEqual(len(list_res.json()), 1)
        sid = list_res.json()[0]['id']

        patch_res = self.client.patch(
            f'/api/shipments/{sid}/',
            {'dispatch_status': 'Delivered', 'notes': 'Signed by Principal'},
            format='json',
        )
        self.assertEqual(patch_res.status_code, 200)
        self.assertEqual(patch_res.json()['dispatch_status'], 'Delivered')
        self.assertEqual(patch_res.json()['notes'], 'Signed by Principal')

    def test_courier_batch_per_school_contents(self):
        self.client.post('/api/selections/', {'school_ids': [self.s1.id, self.s2.id]}, format='json')
        sels = self.client.get('/api/selections/').json()['items']
        res = self.client.post(
            '/api/shipments/log-batch/',
            {
                'courier_partner': 'ST Courier',
                'dispatch_status': 'Packed',
                'items': [
                    {
                        'selection_id': sels[0]['id'],
                        'package_contents': '50 Diaries',
                        'tracking_number': 'ST1001',
                        'notes': 'Box 1',
                    },
                    {
                        'selection_id': sels[1]['id'],
                        'package_contents': 'Textbooks',
                        'tracking_number': 'ST1002',
                        'notes': 'Box 2',
                    },
                ],
            },
            format='json',
        )
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.json()['created'], 2)
        logs = self.client.get('/api/shipments/', {'dispatch_status': 'Packed'}).json()
        contents = {row['package_contents'] for row in logs}
        self.assertEqual(contents, {'50 Diaries', 'Textbooks'})
