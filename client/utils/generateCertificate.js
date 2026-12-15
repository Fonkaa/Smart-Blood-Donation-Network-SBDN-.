import { jsPDF } from 'jspdf';

export const generateCertificate = (donorData, hospitalName = 'SBDN Network Hospital') => {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  // Page dimensions (A4 landscape: 297 x 210 mm)
  const width = 297;
  const height = 210;

  // Background Border & Frame
  doc.setLineWidth(1.5);
  doc.setDrawColor(220, 38, 38); // Red border
  doc.rect(12, 12, width - 24, height - 24);

  doc.setLineWidth(0.5);
  doc.setDrawColor(203, 213, 225);
  doc.rect(15, 15, width - 30, height - 30);

  // Header Icon / Branding
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(220, 38, 38);
  doc.text('🩸 SMART BLOOD DONATION NETWORK', width / 2, 35, { align: 'center' });

  doc.setFontSize(11);
  doc.setTextColor(100, 116, 139);
  doc.text('OFFICIAL CERTIFICATE OF LIFE-SAVING APPRECIATION', width / 2, 43, { align: 'center' });

  // Main Title
  doc.setFontSize(32);
  doc.setTextColor(15, 23, 42);
  doc.text('Certificate of Heroism', width / 2, 68, { align: 'center' });

  // Presented To Text
  doc.setFontSize(12);
  doc.setTextColor(100, 116, 139);
  doc.text('This official certificate is proudly presented to', width / 2, 82, { align: 'center' });

  // Donor Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(220, 38, 38);
  doc.text(donorData.name || 'Valued Donor Hero', width / 2, 98, { align: 'center' });

  // Description / Impact Body
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  doc.setTextColor(51, 65, 85);
  const declarationText = `In recognition of your outstanding altruism, commitment, and noble contribution of blood type [${donorData.blood_group || 'N/A'}] facilitated via ${hospitalName}. Your selfless act directly restores health and saves precious lives within our community network.`;
  
  doc.text(declarationText, width / 2, 115, { align: 'center', maxWidth: 210 });

  // Details Grid Box
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(50, 133, width - 100, 26, 3, 3, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(50, 133, width - 100, 26, 3, 3, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  
  doc.text(`Total Donations: ${donorData.total_donations || 1}`, 75, 149, { align: 'center' });
  doc.text(`Reward Points: ${donorData.reward_points || 50} pts`, 148, 149, { align: 'center' });
  doc.text(`Standing: ${donorData.current_badge || 'Active Hero'}`, 222, 149, { align: 'center' });

  // Signatures / Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);

  doc.line(65, 178, 115, 178);
  doc.text('Authorized Medical Director', 90, 184, { align: 'center' });
  doc.text(hospitalName, 90, 190, { align: 'center' });

  doc.line(width - 115, 178, width - 65, 178);
  doc.text('SBDN Network Administration', width - 90, 184, { align: 'center' });
  doc.text(`Issued On: ${new Date().toLocaleDateString()}`, width - 90, 190, { align: 'center' });

  // Save PDF file
  doc.save(`SBDN_Donation_Certificate_${donorData.name ? donorData.name.replace(/\s+/g, '_') : 'Hero'}.pdf`);
};