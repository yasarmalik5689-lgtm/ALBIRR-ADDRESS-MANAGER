import ExcelJS from 'exceljs';

function triggerDownload(buffer, filename) {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function styleHeaderRow(row) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0F294A' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });
}

export async function exportSelectedToExcel(items, title = 'Albirr_Courier_Dispatch') {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Albirr Address Manager';
  const sheet = workbook.addWorksheet('Courier Dispatch');

  sheet.columns = [
    { header: 'Sl. No.', key: 'sl_no', width: 8 },
    { header: 'Affiliation No', key: 'affiliation_no', width: 18 },
    { header: 'School Name', key: 'name', width: 38 },
    { header: 'Affiliation Type', key: 'affiliation_type', width: 18 },
    { header: 'District', key: 'district', width: 20 },
    { header: 'State / Region', key: 'state_region', width: 16 },
    { header: 'Courier Address', key: 'address', width: 45 },
    { header: 'PIN Code', key: 'pin_code', width: 12 },
    { header: 'Primary Phone', key: 'phone_primary', width: 16 },
    { header: 'Secondary Phone', key: 'phone_secondary', width: 16 },
    { header: 'Dispatch Notes', key: 'notes', width: 24 },
  ];

  styleHeaderRow(sheet.getRow(1));

  items.forEach((item, index) => {
    const row = sheet.addRow({
      sl_no: index + 1,
      affiliation_no: item.effective_affiliation_no || item.school?.affiliation_no || 'MANUAL',
      name: item.effective_name,
      affiliation_type: item.effective_affiliation_type || item.school?.affiliation_type || 'Manual Entry',
      district: item.effective_district || item.school?.district || '',
      state_region: item.effective_state_region || item.school?.state_region || '',
      address: item.effective_address || '(Address Pending)',
      pin_code: item.effective_pin_code,
      phone_primary: item.effective_phone_primary,
      phone_secondary: item.effective_phone_secondary,
      notes: item.notes || '',
    });
    row.eachCell((cell) => {
      cell.alignment = { vertical: 'top', wrapText: true };
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const dateStr = new Date().toISOString().slice(0, 10);
  triggerDownload(buffer, `${title}_${dateStr}.xlsx`);
}

export async function exportSchoolsToExcel(schools, filenamePrefix = 'Albirr_School_Directory') {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Albirr Address Manager';
  const sheet = workbook.addWorksheet('Schools Directory');

  sheet.columns = [
    { header: 'Sl. No.', key: 'sl_no', width: 8 },
    { header: 'Affiliation No', key: 'affiliation_no', width: 18 },
    { header: 'School Name (2027 Diary PDF)', key: 'name', width: 38 },
    { header: 'School Name (Excel)', key: 'excel_name', width: 38 },
    { header: 'Affiliation Type', key: 'affiliation_type', width: 18 },
    { header: 'District', key: 'district', width: 20 },
    { header: 'State / Region', key: 'state_region', width: 16 },
    { header: 'Address', key: 'address', width: 45 },
    { header: 'PIN Code', key: 'pin_code', width: 12 },
    { header: 'New Phone 1 (Primary)', key: 'phone_primary', width: 18 },
    { header: 'New Phone 2 (Secondary)', key: 'phone_secondary', width: 18 },
    { header: 'Old Phone No', key: 'phone_old', width: 16 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Verification Note', key: 'verification_note', width: 28 },
  ];

  styleHeaderRow(sheet.getRow(1));

  schools.forEach((s, idx) => {
    const row = sheet.addRow({
      sl_no: idx + 1,
      affiliation_no: s.affiliation_no,
      name: s.name,
      excel_name: s.excel_name,
      affiliation_type: s.affiliation_type,
      district: s.district,
      state_region: s.state_region,
      address: s.address,
      pin_code: s.pin_code,
      phone_primary: s.phone_primary,
      phone_secondary: s.phone_secondary,
      phone_old: s.phone_old,
      status: s.status,
      verification_note: s.verification_note,
    });
    row.eachCell((cell) => {
      cell.alignment = { vertical: 'top', wrapText: true };
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const dateStr = new Date().toISOString().slice(0, 10);
  triggerDownload(buffer, `${filenamePrefix}_${dateStr}.xlsx`);
}

export async function downloadImportTemplate() {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Import Template');

  sheet.columns = [
    { header: 'Affiliation No', key: 'affiliation_no', width: 20 },
    { header: 'School Name (2027 Diary PDF)', key: 'name', width: 36 },
    { header: 'School Name (Excel)', key: 'excel_name', width: 36 },
    { header: 'Affiliation Type', key: 'affiliation_type', width: 18 },
    { header: 'District', key: 'district', width: 20 },
    { header: 'State / Region', key: 'state_region', width: 16 },
    { header: 'Address', key: 'address', width: 45 },
    { header: 'PIN Code', key: 'pin_code', width: 12 },
    { header: 'New Phone 1 (Primary)', key: 'phone_primary', width: 18 },
    { header: 'New Phone 2 (Secondary)', key: 'phone_secondary', width: 18 },
    { header: 'Status', key: 'status', width: 12 },
  ];

  styleHeaderRow(sheet.getRow(1));
  sheet.addRow({
    affiliation_no: 'ABIPS26-100999',
    name: 'Example Albirr School, Tirur',
    excel_name: 'EXAMPLE ALBIRR SCHOOL TIRUR',
    affiliation_type: 'Pre-Primary',
    district: 'MALAPPURAM',
    state_region: 'Kerala',
    address: 'Example Nagar, Tirur P.O., Malappuram - 676101',
    pin_code: '676101',
    phone_primary: '9876543210',
    phone_secondary: '9876501234',
    status: 'Active',
  });

  const buffer = await workbook.xlsx.writeBuffer();
  triggerDownload(buffer, 'Albirr_Import_Template.xlsx');
}

export async function exportShipmentsToExcel(shipments) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Albirr Address Manager';
  const sheet = workbook.addWorksheet('Courier Dispatch Log');

  sheet.columns = [
    { header: 'Sl. No.', key: 'sl_no', width: 8 },
    { header: 'Sent Date', key: 'sent_date', width: 14 },
    { header: 'Recipient / School', key: 'recipient_name', width: 38 },
    { header: 'Affiliation No', key: 'affiliation_no', width: 18 },
    { header: 'District', key: 'district', width: 18 },
    { header: 'Courier Partner', key: 'courier_partner', width: 18 },
    { header: 'Tracking Number', key: 'tracking_number', width: 22 },
    { header: 'Status', key: 'dispatch_status', width: 14 },
    { header: 'Contents', key: 'package_contents', width: 24 },
    { header: 'Phone', key: 'phone', width: 22 },
    { header: 'Notes', key: 'notes', width: 24 },
  ];

  styleHeaderRow(sheet.getRow(1));

  shipments.forEach((s, idx) => {
    const row = sheet.addRow({
      sl_no: idx + 1,
      sent_date: s.sent_date || '',
      recipient_name: s.recipient_name,
      affiliation_no: s.affiliation_no,
      district: s.district,
      courier_partner: s.courier_partner,
      tracking_number: s.tracking_number,
      dispatch_status: s.dispatch_status,
      package_contents: s.package_contents,
      phone: s.phone,
      notes: s.notes,
    });
    row.eachCell((cell) => {
      cell.alignment = { vertical: 'top', wrapText: true };
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const dateStr = new Date().toISOString().slice(0, 10);
  triggerDownload(buffer, `Albirr_Courier_Log_${dateStr}.xlsx`);
}

export async function exportManualAddressesToExcel(
  addresses,
  filenamePrefix = 'Albirr_Manual_Addresses'
) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Albirr Address Manager';
  const sheet = workbook.addWorksheet('Manual Addresses');

  sheet.columns = [
    { header: 'Sl. No.', key: 'sl_no', width: 8 },
    { header: 'Recipient / Name', key: 'name', width: 38 },
    { header: 'District / City', key: 'district', width: 20 },
    { header: 'State / Country', key: 'state_region', width: 16 },
    { header: 'Courier Address', key: 'address', width: 45 },
    { header: 'PIN Code', key: 'pin_code', width: 12 },
    { header: 'Primary Phone', key: 'phone_primary', width: 18 },
    { header: 'Secondary Phone', key: 'phone_secondary', width: 18 },
    { header: 'Notes', key: 'notes', width: 26 },
  ];

  styleHeaderRow(sheet.getRow(1));

  addresses.forEach((m, idx) => {
    const row = sheet.addRow({
      sl_no: idx + 1,
      name: m.name,
      district: m.district,
      state_region: m.state_region,
      address: m.address,
      pin_code: m.pin_code,
      phone_primary: m.phone_primary,
      phone_secondary: m.phone_secondary,
      notes: m.notes || '',
    });
    row.eachCell((cell) => {
      cell.alignment = { vertical: 'top', wrapText: true };
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const dateStr = new Date().toISOString().slice(0, 10);
  triggerDownload(buffer, `${filenamePrefix}_${dateStr}.xlsx`);
}
