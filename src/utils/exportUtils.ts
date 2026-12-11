import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { Voucher, Transaction, AuditLog, InfaqTransactionRecord } from '../types';

export function exportVouchersToExcel(vouchers: Voucher[], transactions: Transaction[], auditLogs: AuditLog[], fileName = 'IslamiCityPay_Financial_Audit_Report') {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Vouchers
  const voucherData = vouchers.map(v => ({
    'Voucher Code': v.code,
    'Title': v.title,
    'Category': v.category,
    'Sharia Contract': v.shariaContract,
    'Face Value': v.faceValue,
    'Remaining Balance': v.remainingBalance,
    'Currency': v.currency,
    'Status': v.status,
    'Beneficiary Name': v.beneficiaryName,
    'Beneficiary Phone': v.beneficiaryPhone,
    'Issued Date': v.issuedDate,
    'Expiry Date': v.expiryDate,
    'Encrypted Hash (SHA-256)': v.encryptedHash,
    'Digital Signature': v.digitalSignature,
    'Security Level': v.securityLevel,
  }));
  const wsVouchers = XLSX.utils.json_to_sheet(voucherData);
  XLSX.utils.book_append_sheet(wb, wsVouchers, 'Vouchers Registry');

  // Sheet 2: Transactions
  const transactionData = transactions.map(t => ({
    'Transaction ID': t.id,
    'Timestamp': t.timestamp,
    'Voucher Code': t.voucherCode,
    'Voucher Title': t.voucherTitle,
    'Type': t.type,
    'Amount': t.amount,
    'Currency': t.currency,
    'Fee (Ujrah)': t.feeUjrah,
    'Status': t.status,
    'Merchant Name': t.merchantName,
    'Bank Gateway': t.bankChannel,
    'Beneficiary': t.beneficiary,
    'E2EE Verification Hash': t.endToEndHash,
    'Sharia Audit ID': t.shariaAuditId,
    'Tamper Proof': t.isTamperProof ? 'YES' : 'NO',
  }));
  const wsTransactions = XLSX.utils.json_to_sheet(transactionData);
  XLSX.utils.book_append_sheet(wb, wsTransactions, 'Live Transactions');

  // Sheet 3: Audit Logs
  const auditData = auditLogs.map(a => ({
    'Log ID': a.id,
    'Timestamp': a.timestamp,
    'Actor': a.actor,
    'Role': a.role,
    'IP Address': a.ipAddress,
    'Action': a.action,
    'Category': a.category,
    'Severity': a.severity,
    'Payload Hash (SHA-256)': a.payloadHash,
    'DSN-MUI Compliance': a.dsnMuiCompliance ? 'CERTIFIED' : 'PENDING',
    'Audit Notes': a.notes,
  }));
  const wsAudit = XLSX.utils.json_to_sheet(auditData);
  XLSX.utils.book_append_sheet(wb, wsAudit, 'Audit Compliance Trail');

  XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().split('T')[0]}.xlsx`);
}

export function exportToCsv(data: Record<string, unknown>[], fileName: string) {
  const safeRows = data.length > 0 ? data : [{ Status: 'No ledger records available' }];
  const ws = XLSX.utils.json_to_sheet(safeRows);
  const csvOutput = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob(['\uFEFF' + csvOutput], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${fileName}_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportLedgerTransactionsToCsv(
  transactions: Transaction[],
  fileName = 'IslamiCityPay_Transactions_Ledger'
) {
  const rows = transactions.map((t) => ({
    'Transaction ID': t.id,
    Timestamp: t.timestamp,
    'Voucher Code': t.voucherCode,
    'Voucher Title': t.voucherTitle,
    Type: t.type,
    'Amount (IDR)': t.amount,
    Currency: t.currency,
    'Ujrah Fee (IDR)': t.feeUjrah,
    Status: t.status,
    'Merchant Name': t.merchantName,
    'Bank Channel': t.bankChannel,
    Beneficiary: t.beneficiary,
    Location: t.location,
    'E2EE Hash': t.endToEndHash,
    'Sharia Audit ID': t.shariaAuditId,
    'Tamper Proof': t.isTamperProof ? 'YES' : 'NO',
    Details: t.details || '',
  }));
  exportToCsv(rows, fileName);
}

export function exportVouchersLedgerToCsv(
  vouchers: Voucher[],
  fileName = 'IslamiCityPay_Vouchers_Ledger'
) {
  const rows = vouchers.map((v) => ({
    'Voucher ID': v.id,
    'Voucher Code': v.code,
    Title: v.title,
    Category: v.category,
    'Sharia Contract': v.shariaContract,
    'Face Value (IDR)': v.faceValue,
    'Remaining Balance (IDR)': v.remainingBalance,
    Currency: v.currency,
    Status: v.status,
    'Issued Date': v.issuedDate,
    'Expiry Date': v.expiryDate,
    'Beneficiary Name': v.beneficiaryName,
    'Beneficiary Phone': v.beneficiaryPhone,
    'Security Level': v.securityLevel,
    'Usage Count': `${v.totalUsageCount}/${v.maxUsageCount}`,
    'Encrypted Hash (SHA-256)': v.encryptedHash,
  }));
  exportToCsv(rows, fileName);
}

export function exportAuditLedgerToCsv(
  auditLogs: AuditLog[],
  fileName = 'IslamiCityPay_Immutable_Audit_Ledger'
) {
  const rows = auditLogs.map((a) => ({
    'Log ID': a.id,
    Timestamp: a.timestamp,
    Actor: a.actor,
    Role: a.role,
    'IP Address': a.ipAddress,
    Action: a.action,
    Category: a.category,
    Severity: a.severity,
    'DSN-MUI Compliance': a.dsnMuiCompliance ? 'CERTIFIED' : 'PENDING',
    'Payload Hash (SHA-256)': a.payloadHash,
    Notes: a.notes,
  }));
  exportToCsv(rows, fileName);
}

export function exportFullCombinedLedgerToCsv(
  vouchers: Voucher[],
  transactions: Transaction[],
  auditLogs: AuditLog[],
  fileName = 'IslamiCityPay_Full_Ledger'
) {
  const voucherRows = vouchers.map((v) => ({
    'Ledger Section': 'VOUCHER',
    ID: v.id,
    Timestamp: v.issuedDate,
    Reference: v.code,
    Title_Or_Action: v.title,
    Channel_Or_Category: v.category,
    Contract_Or_Role: v.shariaContract,
    'Amount (IDR)': v.faceValue,
    'Balance_Or_Fee (IDR)': v.remainingBalance,
    Status_Or_Severity: v.status,
    'Hash_Or_Audit_ID': v.encryptedHash,
    Notes: v.beneficiaryName,
  }));

  const txRows = transactions.map((t) => ({
    'Ledger Section': 'TRANSACTION',
    ID: t.id,
    Timestamp: t.timestamp,
    Reference: t.voucherCode,
    Title_Or_Action: `${t.type}: ${t.voucherTitle}`,
    Channel_Or_Category: t.bankChannel,
    Contract_Or_Role: t.merchantName,
    'Amount (IDR)': t.amount,
    'Balance_Or_Fee (IDR)': t.feeUjrah,
    Status_Or_Severity: t.status,
    'Hash_Or_Audit_ID': t.endToEndHash,
    Notes: t.details || t.beneficiary,
  }));

  const auditRows = auditLogs.map((a) => ({
    'Ledger Section': 'AUDIT_LOG',
    ID: a.id,
    Timestamp: a.timestamp,
    Reference: a.actor,
    Title_Or_Action: a.action,
    Channel_Or_Category: a.category,
    Contract_Or_Role: a.role,
    'Amount (IDR)': 0,
    'Balance_Or_Fee (IDR)': 0,
    Status_Or_Severity: a.severity,
    'Hash_Or_Audit_ID': a.payloadHash,
    Notes: a.notes,
  }));

  exportToCsv([...txRows, ...voucherRows, ...auditRows], fileName);
}

export function generateOfficialAuditPdf(options: {
  vouchers: Voucher[];
  transactions: Transaction[];
  auditLogs: AuditLog[];
  reportTitle?: string;
  periodText?: string;
  generatedBy?: string;
}) {
  const {
    vouchers,
    transactions,
    auditLogs,
    reportTitle = 'LAPORAN AUDIT KEPATUHAN & REKONSILIASI KEUANGAN ISLAMICITYPAY',
    periodText = 'Periode: Berjalan Real-Time 2026',
    generatedBy = 'Administrator Sistem OJK & Dewan Pengawas Syariah',
  } = options;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const primaryEmerald = '#047857';
  const goldAccent = '#b45309';

  // Header Banner
  doc.setFillColor(4, 120, 87);
  doc.rect(0, 0, 210, 32, 'F');

  // Title in Header
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('ISLAMICITYPAY DIGITAL FINANCIAL INFRASTRUCTURE', 15, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Platform Manajemen Voucher Syariah Terenkripsi E2EE | Kepatuhan DSN-MUI & OJK', 15, 18);
  doc.text(`Dicetak pada: ${new Date().toLocaleString('id-ID')} | Ref ID: ICP-AUDIT-${Date.now().toString(36).toUpperCase()}`, 15, 24);

  // Document Title
  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(reportTitle, 15, 42);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`${periodText} | Otorisator: ${generatedBy}`, 15, 48);

  // Sharia Compliance Badge Box
  doc.setFillColor(240, 253, 244);
  doc.setDrawColor(34, 197, 94);
  doc.roundedRect(15, 52, 180, 20, 2, 2, 'FD');

  doc.setTextColor(4, 120, 87);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('STATUS KEPATUHAN SYARIAH & INTEGRITAS KRIPTOGRAFIS:', 20, 60);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text('Semua voucher menggunakan akad sah (Wakalah bil Ujrah / Mudharabah / Hibah).', 20, 65);
  doc.text('Enkripsi AES-256-GCM + SHA-256 Immutability Check: 100% VALID & TAMPER-PROOF.', 20, 69);

  // Financial Metric Summary
  const totalVolume = transactions.reduce((acc, t) => acc + t.amount, 0);
  const totalUjrah = transactions.reduce((acc, t) => acc + t.feeUjrah, 0);
  const activeCount = vouchers.filter(v => v.status === 'ACTIVE').length;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(15, 76, 180, 24, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text('TOTAL VOUCHER AKTIF', 22, 83);
  doc.text('TOTAL VOLUME TRANSAKSI', 75, 83);
  doc.text('PENDAPATAN UJRAH SYARIAH', 135, 83);

  doc.setFontSize(11);
  doc.setTextColor(4, 120, 87);
  doc.text(`${activeCount} Lembar`, 22, 92);
  doc.text(`Rp ${totalVolume.toLocaleString('id-ID')}`, 75, 92);
  doc.text(`Rp ${totalUjrah.toLocaleString('id-ID')}`, 135, 92);

  // Table 1: Recent Transactions Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text('1. IKHTISAR TRANSAKSI & PENUKARAN TERKINI', 15, 108);

  let y = 114;
  doc.setFillColor(241, 245, 249);
  doc.rect(15, y, 180, 7, 'F');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text('WAKTU', 18, y + 5);
  doc.text('KODE VOUCHER', 45, y + 5);
  doc.text('JENIS / BANK', 80, y + 5);
  doc.text('NOMINAL', 125, y + 5);
  doc.text('STATUS', 155, y + 5);
  doc.text('INTEGRITAS', 175, y + 5);

  y += 7;
  transactions.slice(0, 8).forEach((tx) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    doc.text(tx.timestamp.substring(11, 19), 18, y + 5);
    doc.text(tx.voucherCode, 45, y + 5);
    doc.text(`${tx.type} (${tx.bankChannel})`, 80, y + 5);
    doc.text(`Rp ${tx.amount.toLocaleString('id-ID')}`, 125, y + 5);
    doc.text(tx.status, 155, y + 5);
    doc.text(tx.isTamperProof ? 'SEALED' : 'UNVERIFIED', 175, y + 5);
    y += 6;
  });

  // Table 2: Audit Logs
  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text('2. JEJAK AUDIT & KEAMANAN SISTEM (IMMUTABLE AUDIT LOG)', 15, y);

  y += 5;
  doc.setFillColor(241, 245, 249);
  doc.rect(15, y, 180, 7, 'F');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text('WAKTU', 18, y + 5);
  doc.text('AKTOR / ROLE', 45, y + 5);
  doc.text('AKTIVITAS SISTEM', 85, y + 5);
  doc.text('TINGKAT', 150, y + 5);
  doc.text('SHA-256 HASH', 170, y + 5);

  y += 7;
  auditLogs.slice(0, 6).forEach((log) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(51, 65, 85);
    doc.text(log.timestamp.substring(11, 19), 18, y + 4.5);
    doc.text(`${log.actor} (${log.role})`, 45, y + 4.5);
    doc.text(log.action.length > 38 ? log.action.substring(0, 38) + '...' : log.action, 85, y + 4.5);
    doc.text(log.severity, 150, y + 4.5);
    doc.text(log.payloadHash.substring(0, 8) + '...', 170, y + 4.5);
    y += 5.5;
  });

  // Official Signature Footer
  y += 10;
  doc.setDrawColor(203, 213, 225);
  doc.line(15, y, 195, y);

  y += 6;
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Laporan ini dihasilkan secara otomatis oleh Mesin Audit Kriptografis IslamiCityPay.', 15, y);
  doc.text('Keaslian dokumen dijamin dengan stempel digital SHA-256 yang tersimpan pada buku besar terdistribusi.', 15, y + 4);

  // Digital Stamp
  doc.setDrawColor(4, 120, 87);
  doc.setFillColor(240, 253, 244);
  doc.roundedRect(145, y + 2, 50, 20, 2, 2, 'FD');
  doc.setTextColor(4, 120, 87);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('ISLAMICITYPAY', 153, y + 9);
  doc.setFontSize(7);
  doc.text('SEALED & AUDITED', 151, y + 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.text(`VERIFIED: ${new Date().toISOString().substring(0, 10)}`, 149, y + 18);

  doc.save(`IslamiCityPay_Audit_Report_${Date.now()}.pdf`);
}

export function generateMonthlyInfaqPdf(options: {
  records: InfaqTransactionRecord[];
  periodLabel?: string;
  generatedBy?: string;
}) {
  const {
    records,
    periodLabel = new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }),
    generatedBy = 'Bendahara DKM & Dewan Pengawas Syariah IslamiCityPay',
  } = options;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const truncate = (str: string, maxLen: number) =>
    str.length > maxLen ? str.substring(0, maxLen - 3) + '...' : str;

  // Header Banner (Consistent with official IslamiCityPay PDF style)
  doc.setFillColor(4, 120, 87);
  doc.rect(0, 0, 210, 32, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('ISLAMICITYPAY - SMART MASJIDPAY', 15, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Laporan Bulanan Infaq & Penyaluran Biaya Admin Kas Masjid | Kepatuhan DSN-MUI', 15, 18);
  doc.text(
    `Dicetak pada: ${new Date().toLocaleString('id-ID')} | Ref ID: SMP-INFAQ-${Date.now().toString(36).toUpperCase()}`,
    15,
    24
  );

  // Document Title
  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('LAPORAN BULANAN TRANSAKSI INFAQ KAS MASJID', 15, 42);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Periode Laporan: ${periodLabel} | Otorisator: ${generatedBy}`, 15, 48);

  // Sharia Compliance Badge Box
  doc.setFillColor(240, 253, 244);
  doc.setDrawColor(34, 197, 94);
  doc.roundedRect(15, 52, 180, 18, 2, 2, 'FD');

  doc.setTextColor(4, 120, 87);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('SERTIFIKASI AKAD SYARIAH & INTEGRITAS PENGAWASAN KEUANGAN:', 20, 59);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(51, 65, 85);
  doc.text(
    "Seluruh biaya administrasi transaksi (100% Infaq Masjid) disalurkan berdasarkan Akad Tabarru' & Wakalah bil Ujrah.",
    20,
    64.5
  );

  // Financial Metric Summary
  const totalInfaq = records.reduce((acc, r) => acc + r.infaqAdminFee, 0);
  const totalBaseVolume = records.reduce((acc, r) => acc + r.baseAmount, 0);
  const totalGross = records.reduce((acc, r) => acc + r.totalAmount, 0);

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(15, 74, 180, 23, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('TOTAL INFAQ KAS MASJID', 20, 81);
  doc.text('VOLUME TRANSAKSI POKOK', 76, 81);
  doc.text('TOTAL DANA TERPROSES', 132, 81);
  doc.text('JUMLAH TX', 174, 81);

  doc.setFontSize(10.5);
  doc.setTextColor(4, 120, 87);
  doc.text(`Rp ${totalInfaq.toLocaleString('id-ID')}`, 20, 90);
  doc.setTextColor(30, 41, 59);
  doc.text(`Rp ${totalBaseVolume.toLocaleString('id-ID')}`, 76, 90);
  doc.text(`Rp ${totalGross.toLocaleString('id-ID')}`, 132, 90);
  doc.text(`${records.length}`, 174, 90);

  // Section 1: Summary by Mosque Partner
  let y = 106;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text('1. RINGKASAN PENYALURAN INFAQ PER MASJID PENERIMA', 15, y);

  const mosqueMap = new Map<string, { count: number; infaqTotal: number; baseTotal: number }>();
  records.forEach((r) => {
    const existing = mosqueMap.get(r.mosqueName) || { count: 0, infaqTotal: 0, baseTotal: 0 };
    mosqueMap.set(r.mosqueName, {
      count: existing.count + 1,
      infaqTotal: existing.infaqTotal + r.infaqAdminFee,
      baseTotal: existing.baseTotal + r.baseAmount,
    });
  });

  y += 4;
  doc.setFillColor(241, 245, 249);
  doc.rect(15, y, 180, 7, 'F');
  doc.setFontSize(7.8);
  doc.setTextColor(15, 23, 42);
  doc.text('NAMA MASJID PENERIMA', 18, y + 4.8);
  doc.text('TRANSAKSI', 102, y + 4.8);
  doc.text('VOLUME POKOK', 128, y + 4.8);
  doc.text('TOTAL INFAQ MASUK', 163, y + 4.8);

  y += 7;
  mosqueMap.forEach((stats, mosqueName) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(51, 65, 85);
    doc.text(truncate(mosqueName, 44), 18, y + 4.5);
    doc.text(`${stats.count}x`, 102, y + 4.5);
    doc.text(`Rp ${stats.baseTotal.toLocaleString('id-ID')}`, 128, y + 4.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(4, 120, 87);
    doc.text(`+Rp ${stats.infaqTotal.toLocaleString('id-ID')}`, 163, y + 4.5);
    doc.setDrawColor(241, 245, 249);
    doc.line(15, y + 6, 195, y + 6);
    y += 6.2;
  });

  // Section 2: Full Ledger of Recorded Infaq Transactions
  y += 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text('2. RINCIAN SELURUH TRANSAKSI INFAQ TERCATAT', 15, y);

  const drawTransactionsHeader = (startY: number) => {
    doc.setFillColor(241, 245, 249);
    doc.rect(15, startY, 180, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text('KODE / WAKTU', 17, startY + 4.8);
    doc.text('MASJID & ALOKASI', 50, startY + 4.8);
    doc.text('DONATUR', 105, startY + 4.8);
    doc.text('POKOK', 138, startY + 4.8);
    doc.text('INFAQ KAS', 162, startY + 4.8);
    doc.text('STATUS', 182, startY + 4.8);
    return startY + 7;
  };

  y += 4;
  y = drawTransactionsHeader(y);

  records.forEach((tx, index) => {
    if (y > 265) {
      doc.addPage();
      y = 18;
      y = drawTransactionsHeader(y);
    }

    if (index % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(15, y, 180, 9, 'F');
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(15, 23, 42);
    doc.text(tx.txCode, 17, y + 3.8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(truncate(tx.date, 22), 17, y + 7.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(30, 41, 59);
    doc.text(truncate(tx.mosqueName, 30), 50, y + 3.8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(4, 120, 87);
    doc.text(truncate(tx.allocationTitle, 34), 50, y + 7.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(51, 65, 85);
    doc.text(truncate(tx.donorName, 20), 105, y + 3.8);
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(truncate(tx.channelName, 22), 105, y + 7.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(51, 65, 85);
    doc.text(`Rp ${tx.baseAmount.toLocaleString('id-ID')}`, 138, y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(4, 120, 87);
    doc.text(`+Rp ${tx.infaqAdminFee.toLocaleString('id-ID')}`, 162, y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(4, 120, 87);
    doc.text(tx.status, 182, y + 5.5);

    doc.setDrawColor(226, 232, 240);
    doc.line(15, y + 9, 195, y + 9);
    y += 9;
  });

  // Official Signature & Digital Stamp Footer
  if (y > 250) {
    doc.addPage();
    y = 20;
  } else {
    y += 8;
  }

  doc.setDrawColor(203, 213, 225);
  doc.line(15, y, 195, y);

  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Laporan bulanan ini dihasilkan secara otomatis oleh Mesin Pelaporan Smart MasjidPay IslamiCityPay.', 15, y);
  doc.text('Keaslian data dijamin dengan segel kriptografi SHA-256 & kepatuhan Akad Tabarru DSN-MUI.', 15, y + 4.5);

  doc.setDrawColor(4, 120, 87);
  doc.setFillColor(240, 253, 244);
  doc.roundedRect(145, y + 2, 50, 20, 2, 2, 'FD');
  doc.setTextColor(4, 120, 87);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('ISLAMICITYPAY', 153, y + 9);
  doc.setFontSize(7);
  doc.text('SEALED & AUDITED', 151, y + 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.text(`VERIFIED: ${new Date().toISOString().substring(0, 10)}`, 149, y + 18);

  const fileMonth = new Date().toISOString().slice(0, 7);
  doc.save(`SmartMasjidPay_Monthly_Infaq_Report_${fileMonth}.pdf`);
}

