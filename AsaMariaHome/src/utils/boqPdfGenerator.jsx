const formatNaira = (val) =>
  `₦${Math.round(Number(val) || 0).toLocaleString('en-NG')}`;

export function downloadBoqPdfDocument(project, mode = 'ALL') {
  if (!project) return;

  const tiers = project.tiers || {};
  const feeRate = (Number(project.serviceChargePercent) || 12.5) / 100;
  const partnerName =
    project.quotingPartner?.companyName ||
    project.assignedPartner?.firmName ||
    project.assignedPartner?.companyName ||
    'AsaMaria Verified Engineering Partner';
  const partnerLead =
    project.quotingPartner?.contactPerson ||
    project.assignedPartner?.leadEngineer ||
    project.assignedPartner?.contactPerson ||
    'COREN Certified Lead Engineer';
  const partnerReg =
    project.quotingPartner?.regNumber ||
    project.assignedPartner?.corenNumber ||
    project.assignedPartner?.regNumber ||
    'COREN-VERIFIED';

  const tierKeysToRender =
    mode === 'ALL' ? ['base', 'medium', 'exclusive'] : [mode];

  const tierCardsHtml = tierKeysToRender
    .map((k) => {
      const t = tiers[k];
      if (!t) return '';
      const direct = Number(t.directCost) || 0;
      const fee = direct * feeRate;
      const grandTotal = direct + fee;
      const isChosen = (project.selectedTier || 'medium') === k;

      return `
        <div class="tier-card ${isChosen ? 'chosen' : ''}">
          <div class="tier-badge">${t.label || k.toUpperCase()} ${isChosen ? '• SELECTED' : ''}</div>
          <div class="tier-sub">${t.subtitle || ''}</div>
          <div class="tier-price">${formatNaira(grandTotal)}</div>
          <div class="tier-meta">
            <div><span>Direct BOQ Cost:</span><strong>${formatNaira(direct)}</strong></div>
            <div><span>AsaMaria Supervision (${Number(project.serviceChargePercent || 12.5)}%):</span><strong>${formatNaira(fee)}</strong></div>
          </div>
        </div>
      `;
    })
    .join('');

  const breakdownSectionsHtml = tierKeysToRender
    .map((k) => {
      const t = tiers[k];
      if (!t) return '';
      const direct = Number(t.directCost) || 0;
      const fee = direct * feeRate;
      const grandTotal = direct + fee;
      const rows = (t.breakdown || [])
        .map(
          (row, idx) => `
          <tr>
            <td>${idx + 1}</td>
            <td><strong>${row.item}</strong>${row.category ? `<div class="cat-sub">${row.category}</div>` : ''}</td>
            <td class="num">${row.qty ? `${Number(row.qty).toLocaleString()} ${row.unit || ''}` : '1 lot'}</td>
            <td class="num">${row.unitRate ? formatNaira(row.unitRate) : '—'}</td>
            <td class="num"><strong>${formatNaira(row.cost)}</strong></td>
          </tr>
        `
        )
        .join('');

      return `
        <div class="section-block">
          <div class="section-header">
            <span>${t.label || k.toUpperCase()} — Itemized Bill of Quantities (BOQ)</span>
            <span>Total Package: ${formatNaira(grandTotal)}</span>
          </div>
          <table>
            <thead>
              <tr>
                <th style="width:40px;">#</th>
                <th>Work Description & Specification</th>
                <th class="num" style="width:95px;">Qty / Unit</th>
                <th class="num" style="width:120px;">Unit Rate</th>
                <th class="num" style="width:135px;">Line Amount</th>
              </tr>
            </thead>
            <tbody>
              ${rows || '<tr><td colspan="5">Consolidated lump-sum package specification</td></tr>'}
              <tr class="summary-row">
                <td colspan="4">Direct Construction & Material Subtotal</td>
                <td class="num">${formatNaira(direct)}</td>
              </tr>
              <tr class="summary-row">
                <td colspan="4">AsaMaria Escrow & Engineering Supervision Fee (${Number(project.serviceChargePercent || 12.5)}%)</td>
                <td class="num">${formatNaira(fee)}</td>
              </tr>
              <tr class="grand-row">
                <td colspan="4">TOTAL BINDING QUOTATION (${(t.label || k).toUpperCase()})</td>
                <td class="num">${formatNaira(grandTotal)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
    })
    .join('');

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <title>${project.ticketId || project.id} - Official 3-Tier BOQ Quotation</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; background: #ffffff; padding: 32px; font-size: 12px; line-height: 1.45; }
        .header { background: #0f172a; color: #ffffff; padding: 24px 28px; border-radius: 16px; display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 22px; }
        .brand { font-size: 11px; font-weight: 800; letter-spacing: 1.5px; color: #f59e0b; text-transform: uppercase; margin-bottom: 4px; }
        .doc-title { font-size: 20px; font-weight: 800; color: #ffffff; }
        .doc-sub { font-size: 11px; color: #cbd5e1; margin-top: 4px; }
        .ref-box { text-align: right; font-family: monospace; font-size: 11px; }
        .ref-pill { display: inline-block; background: rgba(245, 158, 11, 0.18); border: 1px solid #f59e0b; color: #fbbf24; padding: 4px 10px; border-radius: 999px; font-weight: 700; margin-bottom: 6px; }
        .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 22px; }
        .meta-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 16px; }
        .meta-card h4 { font-size: 10px; text-transform: uppercase; letter-spacing: 0.8px; color: #64748b; margin-bottom: 6px; }
        .meta-card p { font-size: 12px; color: #0f172a; margin-bottom: 3px; }
        .tier-grid { display: grid; grid-template-columns: repeat(${tierKeysToRender.length}, 1fr); gap: 12px; margin-bottom: 24px; }
        .tier-card { border: 1.5px solid #cbd5e1; border-radius: 12px; padding: 14px; background: #ffffff; }
        .tier-card.chosen { border-color: #d97706; background: #fffbeb; }
        .tier-badge { font-size: 10px; font-weight: 800; text-transform: uppercase; color: #b45309; margin-bottom: 4px; }
        .tier-sub { font-size: 10.5px; color: #475569; min-height: 28px; }
        .tier-price { font-size: 17px; font-weight: 900; color: #0f172a; margin: 8px 0; font-family: monospace; }
        .tier-meta div { display: flex; justify-content: space-between; font-size: 10.5px; color: #334155; border-top: 1px dashed #e2e8f0; padding-top: 4px; margin-top: 4px; }
        .section-block { margin-bottom: 22px; page-break-inside: avoid; }
        .section-header { background: #1e293b; color: #ffffff; padding: 9px 14px; border-radius: 8px 8px 0 0; font-weight: 700; font-size: 12px; display: flex; justify-content: space-between; }
        table { width: 100%; border-collapse: collapse; border: 1px solid #cbd5e1; }
        th { background: #f1f5f9; color: #334155; font-size: 10px; text-transform: uppercase; padding: 8px 10px; text-align: left; border-bottom: 1px solid #cbd5e1; }
        td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: top; font-size: 11px; }
        .num { text-align: right; font-family: monospace; }
        .cat-sub { font-size: 9.5px; color: #64748b; }
        .summary-row td { background: #f8fafc; font-weight: 600; color: #334155; }
        .grand-row td { background: #0f172a; color: #fbbf24; font-weight: 800; font-size: 12px; }
        .notes-box { background: #f8fafc; border-left: 4px solid #f59e0b; padding: 12px 16px; border-radius: 6px; margin-bottom: 20px; font-size: 11px; color: #334155; }
        .footer { border-top: 1px solid #e2e8f0; padding-top: 12px; font-size: 10px; color: #64748b; display: flex; justify-content: space-between; }
        @media print { body { padding: 16px; } .header, .grand-row td, .section-header { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <div class="brand">AsaMaria BuildHome • Managed Escrow Construction</div>
          <div class="doc-title">Official 3-Tier Bill of Quantities (BOQ) & Cost Schedule</div>
          <div class="doc-sub">${project.title} • ${project.siteAddress || project.targetLocation || ''}</div>
        </div>
        <div class="ref-box">
          <div class="ref-pill">${project.ticketId || project.id}</div>
          <div>Quote Ref: ${project.quoteReferenceCode || 'AM-BOQ-2026'}</div>
          <div>Generated: ${new Date().toLocaleDateString('en-GB')}</div>
        </div>
      </div>

      <div class="meta-grid">
        <div class="meta-card">
          <h4>Client & Site Specification</h4>
          <p><strong>Client:</strong> ${project.clientName || 'Verified AsaMaria Client'}</p>
          <p><strong>Contact:</strong> ${project.clientEmail || ''} ${project.clientPhone ? `• ${project.clientPhone}` : ''}</p>
          <p><strong>Site Address:</strong> ${project.siteAddress || project.targetLocation || 'On File'}</p>
          <p><strong>Initial Client Budget:</strong> ${formatNaira(project.userBudget)}</p>
        </div>
        <div class="meta-card">
          <h4>Evaluating Engineering & Consulting Firm</h4>
          <p><strong>Partner Firm:</strong> ${partnerName}</p>
          <p><strong>Lead Engineer:</strong> ${partnerLead}</p>
          <p><strong>COREN / CAC Reg:</strong> ${partnerReg}</p>
          <p><strong>Escrow Protection:</strong> 100% Milestone-Verified Disbursement</p>
        </div>
      </div>

      <div class="tier-grid">${tierCardsHtml}</div>

      ${breakdownSectionsHtml}

      ${
        project.consultantRemarks
          ? `<div class="notes-box"><strong>Engineering Assumptions & Consultant Remarks:</strong><br/>${project.consultantRemarks}</div>`
          : ''
      }

      <div class="footer">
        <span>AsaMaria Escrow & Construction Oversight Protocol • Scam-Free Milestone Guarantee</span>
        <span>All amounts in Nigerian Naira (₦) inclusive of 12.5% Supervision & Escrow Fee</span>
      </div>

      <script>
        window.onload = function() {
          setTimeout(function() { window.print(); }, 300);
        };
      </script>
    </body>
    </html>
  `;

  const printWindow = window.open('', '_blank', 'width=1024,height=800');
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  }
}