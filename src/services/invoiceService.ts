import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { formatDate, formatPrice } from '../lib/utils';

export const generateInvoice = (order: any, company: any) => {
  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42); // slate-900
  doc.text('FACTURE', 105, 20, { align: 'center' });
  
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139); // slate-500
  doc.text(`N° Facture: INV-${order.id.substring(0, 8).toUpperCase()}`, 105, 28, { align: 'center' });
  doc.text(`Date: ${formatDate(new Date().toISOString())}`, 105, 33, { align: 'center' });

  // Company Info (Transitaire)
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text('TRANSITAIRE', 20, 50);
  doc.setFontSize(11);
  doc.text(company?.name || 'Transify Partner', 20, 58);
  doc.setTextColor(100, 116, 139);
  doc.text(company?.address || 'Adresse non spécifiée', 20, 64);
  doc.text(company?.phone || 'Téléphone non spécifié', 20, 70);

  // Client Info
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text('CLIENT', 140, 50);
  doc.setFontSize(11);
  doc.text(order.clientName, 140, 58);
  doc.setTextColor(100, 116, 139);
  doc.text(order.clientPhone, 140, 64);
  doc.text(order.destination, 140, 70);

  // Order Details Header
  doc.setDrawColor(241, 245, 249); // slate-100
  doc.line(20, 80, 190, 80);

  // Table
  (doc as any).autoTable({
    startY: 90,
    head: [['Description', 'Détails', 'Montant']],
    body: [
      ['Désignation', order.serviceType === 'aérien' ? 'Fret Aérien' : 'Fret Maritime', ''],
      ['Référence Tracking', order.trackingNumber || order.id, ''],
      ['Dimensions/Poids', order.serviceType === 'maritime' ? `${order.cbm?.toFixed(3) || '0.000'} CBM` : `${order.weight || '0.0'} kg`, ''],
      ['Destination', order.destination, ''],
      ['Statut de Paiement', order.paymentStatus === 'paid' ? 'PAYÉ' : 'À PAYER', ''],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    styles: { fontSize: 10, cellPadding: 5 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 50 },
      1: { cellWidth: 80 },
      2: { halign: 'right', fontStyle: 'bold' }
    }
  });

  // Totals
  const finalY = (doc as any).lastAutoTable.finalY + 10;
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('TOTAL FINAL', 140, finalY);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(formatPrice(order.price || 0), 190, finalY, { align: 'right' });

  // Footer
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text('Merci de votre confiance.', 105, 280, { align: 'center' });
  doc.text('Document généré par Transify - Plateforme de gestion logistique', 105, 285, { align: 'center' });

  // Save PDF
  doc.save(`Facture-${order.id.substring(0, 8)}.pdf`);
};
