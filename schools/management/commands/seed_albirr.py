import csv
from pathlib import Path

from django.core.management.base import BaseCommand

from schools.services.importer import upsert_school_rows


class Command(BaseCommand):
    help = 'Seed the database with Albirr Schools master directory and Teacher Education records.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--reset',
            action='store_true',
            help='Delete existing schools before seeding.',
        )

    def handle(self, *args, **options):
        from schools.models import School

        if options['reset']:
            deleted, _ = School.objects.all().delete()
            self.stdout.write(self.style.WARNING(f'Cleared {deleted} existing records.'))

        data_dir = Path(__file__).resolve().parent.parent.parent / 'data'
        master_csv = data_dir / 'albirr_master.csv'
        teacher_csv = data_dir / 'albirr_teacher_ed.csv'

        with master_csv.open('r', encoding='utf-8-sig', newline='') as f:
            master_rows = list(csv.DictReader(f))

        res_master = upsert_school_rows(master_rows)
        self.stdout.write(
            self.style.SUCCESS(
                f"Master CSV: created={res_master['created']}, updated={res_master['updated']}, "
                f"skipped={res_master['skipped']}, errors={len(res_master['errors'])}"
            )
        )

        teacher_rows = []
        with teacher_csv.open('r', encoding='utf-8-sig', newline='') as f:
            for idx, row in enumerate(csv.DictReader(f), start=1):
                row['Affiliation No'] = f'ATED27-{idx:02d}'
                row['Affiliation Type'] = 'Teacher Education'
                row['Status'] = 'Active'
                row['Verification Note'] = '2027 Diary PDF (Teacher Education)'
                teacher_rows.append(row)

        res_teacher = upsert_school_rows(teacher_rows)
        self.stdout.write(
            self.style.SUCCESS(
                f"Teacher Ed CSV: created={res_teacher['created']}, updated={res_teacher['updated']}"
            )
        )
