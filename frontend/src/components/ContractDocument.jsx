// ============================================================
// Printable pawn contract / ticket — designed to look like a real
// official form (bordered frame, header band, boxed field cells).
// Bilingual (Khmer + English). Most text is editable from Settings.
// Rendered inside #print-root; shown only when printing.
// ============================================================

const money = (n) => `$${Number(n || 0).toFixed(2)}`;

export default function ContractDocument({ contract: c, shop }) {
  if (!c) return null;

  const totalRedeem = Number(c.principal_amount) + Number(c.term_interest || 0);
  const accent = shop?.accent_color || '#111827';
  const termLines = (shop?.terms || '').split('\n').map((t) => t.trim()).filter(Boolean);
  const docTitle = shop?.doc_title || 'បណ្ណបញ្ចាំ · PAWN CONTRACT';

  return (
    <div
      className="mx-auto max-w-3xl bg-white text-[12px] text-black"
      style={{ border: `2px solid ${accent}` }}
    >
      {/* ---------- Header ---------- */}
      <table className="w-full border-collapse">
        <tbody>
          <tr>
            <td className="w-24 p-3 align-middle">
              {shop?.logo_url ? (
                <img src={shop.logo_url} alt="logo" className="h-16 w-16 object-contain" />
              ) : null}
            </td>
            <td className="p-3 text-center align-middle">
              <div className="text-2xl font-bold leading-tight" style={{ color: accent }}>
                {shop?.shop_name || 'Pawn Shop'}
              </div>
              {shop?.shop_address && <div className="text-[11px]">{shop.shop_address}</div>}
              {shop?.shop_phone && <div className="text-[11px]">Tel: {shop.shop_phone}</div>}
            </td>
            <td className="w-40 p-3 align-middle">
              <table className="w-full border-collapse text-[10px]" style={cellBorder(accent)}>
                <tbody>
                  <MetaCell label="No." value={c.contract_number} accent={accent} />
                  <MetaCell label="Start" value={c.start_date} accent={accent} />
                  <MetaCell label="Due" value={c.due_date} accent={accent} />
                  <MetaCell label="Term" value={`${c.term_days} days`} accent={accent} />
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>

      {/* ---------- Title band ---------- */}
      <div
        className="py-1.5 text-center text-base font-bold tracking-wide text-white"
        style={{ background: accent }}
      >
        {docTitle}
      </div>

      <div className="p-4">
        {/* ---------- Customer ---------- */}
        <SectionBar accent={accent} kh="ព័ត៌មានអតិថិជន" en="Customer Information" />
        <div className="flex gap-3">
          <table className="flex-1 border-collapse text-[12px]" style={cellBorder('#999')}>
            <tbody>
              <FieldRow kh="ឈ្មោះ" en="Name" value={`${c.customer?.first_name || ''} ${c.customer?.last_name || ''}`} />
              <FieldRow kh="ទូរស័ព្ទ" en="Phone" value={c.customer?.phone} />
              <FieldRow kh="អត្តសញ្ញាណប័ណ្ណ" en="National ID" value={c.customer?.national_id || '—'} />
              <FieldRow kh="អាសយដ្ឋាន" en="Address" value={c.customer?.address || '—'} />
            </tbody>
          </table>
          <PhotoBox url={c.customer?.national_id_photo_url} label="ID Photo" h="h-24" />
        </div>

        {/* ---------- Item ---------- */}
        <SectionBar accent={accent} kh="ព័ត៌មានទំនិញ" en="Item Information" />
        <div className="flex gap-3">
          <table className="flex-1 border-collapse text-[12px]" style={cellBorder('#999')}>
            <tbody>
              <FieldRow kh="ទំនិញ" en="Item" value={c.item?.item_name} />
              <FieldRow kh="ប្រភេទ" en="Category" value={c.item?.category} />
              <FieldRow kh="លេខសម្គាល់/IMEI" en="Serial/IMEI" value={c.item?.serial_number || '—'} />
              <FieldRow kh="ស្ថានភាព" en="Condition" value={c.item?.condition || '—'} />
              <FieldRow kh="ទីតាំងទុក" en="Storage" value={c.item?.storage_location_tag || '—'} />
            </tbody>
          </table>
          <PhotoBox url={c.item?.photo_url} label="Item Photo" h="h-28" />
        </div>

        {/* ---------- Loan terms ---------- */}
        <SectionBar accent={accent} kh="លក្ខខណ្ឌប្រាក់កម្ចី" en="Loan Terms" />
        <table className="w-full border-collapse text-[12px]" style={cellBorder('#333')}>
          <tbody>
            <TermRow kh="ប្រាក់ដើម" en="Principal" value={money(c.principal_amount)} />
            <TermRow kh="អត្រាការប្រាក់ (ក្នុង១ខែ)" en="Interest rate (monthly)" value={`${c.interest_rate_percentage}%`} />
            <TermRow kh="ការប្រាក់សម្រាប់រយៈពេលនេះ" en={`Interest (${c.term_days} days)`} value={money(c.term_interest)} />
            <TermRow kh="សរុបត្រូវសងដើម្បីលោះ" en="Total to redeem" value={money(totalRedeem)} accent={accent} bold />
          </tbody>
        </table>

        {/* ---------- Terms & conditions ---------- */}
        {termLines.length > 0 && (
          <>
            <SectionBar accent={accent} kh="លក្ខខណ្ឌ" en="Terms & Conditions" />
            <ol className="ml-5 list-decimal text-[10.5px] leading-relaxed">
              {termLines.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ol>
          </>
        )}

        {/* ---------- Signatures ---------- */}
        <div className="mt-10 grid grid-cols-2 gap-8 text-center text-[11px]">
          <SignBox kh="ហត្ថលេខាអតិថិជន" en="Customer Signature" />
          <SignBox kh="ហត្ថលេខាម្ចាស់ហាង" en="Shop Owner Signature" />
        </div>
      </div>

      {/* ---------- Footer ---------- */}
      <div className="border-t px-4 py-2 text-center text-[10px] text-gray-600" style={{ borderColor: accent }}>
        {shop?.footer_note && <div className="mb-0.5 font-medium">{shop.footer_note}</div>}
        <div>{c.contract_number} · Printed {new Date().toLocaleDateString()}</div>
      </div>
    </div>
  );
}

// --- helpers ---------------------------------------------------------

function cellBorder(color) {
  return { border: `1px solid ${color}` };
}

function SectionBar({ accent, kh, en }) {
  return (
    <div
      className="mb-1 mt-4 px-2 py-1 text-[13px] font-bold text-white"
      style={{ background: accent }}
    >
      {kh} · {en}
    </div>
  );
}

function FieldRow({ kh, en, value }) {
  return (
    <tr>
      <td className="border px-2 py-1 align-top" style={{ borderColor: '#999', background: '#f3f4f6', width: '42%' }}>
        {kh} <span className="text-[10px] text-gray-500">/ {en}</span>
      </td>
      <td className="border px-2 py-1 font-medium" style={{ borderColor: '#999' }}>
        {value}
      </td>
    </tr>
  );
}

function TermRow({ kh, en, value, bold, accent }) {
  return (
    <tr style={bold ? { background: hexToTint(accent), fontWeight: 700 } : undefined}>
      <td className="border px-2 py-1" style={{ borderColor: '#333' }}>
        {kh} <span className="text-[10px] text-gray-600">/ {en}</span>
      </td>
      <td className="border px-2 py-1 text-right" style={{ borderColor: '#333' }}>
        {value}
      </td>
    </tr>
  );
}

function MetaCell({ label, value, accent }) {
  return (
    <tr>
      <td className="border px-1.5 py-0.5" style={{ borderColor: accent, background: '#f3f4f6' }}>
        {label}
      </td>
      <td className="border px-1.5 py-0.5 font-bold" style={{ borderColor: accent }}>
        {value}
      </td>
    </tr>
  );
}

function PhotoBox({ url, label, h }) {
  if (!url) return null;
  return (
    <div className="flex flex-col items-center">
      <img src={url} alt={label} className={`${h} w-auto border border-gray-400 object-contain`} />
      <span className="mt-0.5 text-[9px] text-gray-500">{label}</span>
    </div>
  );
}

function SignBox({ kh, en }) {
  return (
    <div>
      <div className="h-12" />
      <div className="border-t border-black pt-1">{kh}</div>
      <div className="text-[10px] text-gray-600">{en}</div>
    </div>
  );
}

// Very light tint of the accent for the highlighted total row.
function hexToTint(hex) {
  try {
    const h = hex.replace('#', '');
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, 0.12)`;
  } catch {
    return '#f3f4f6';
  }
}
