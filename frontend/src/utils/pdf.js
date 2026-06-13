// ============================================================
// High-resolution PDF export. Renders a DOM element to a canvas
// at 3x scale (crisp text + images), then places it into an A4
// jsPDF document and downloads it. Works with Khmer text because
// html2canvas uses the page's already-loaded fonts.
// ============================================================

export async function exportElementToPdf(el, filename) {
  // Lazy-load the heavy PDF libraries only when a PDF is actually generated,
  // so they don't bloat the initial page load (faster first open).
  const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ]);

  // Make sure fonts are ready so Khmer/Inter render before capture.
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const canvas = await html2canvas(el, {
    scale: 3, // high resolution
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
  });

  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const pageW = pdf.internal.pageSize.getWidth(); // 210mm
  const pageH = pdf.internal.pageSize.getHeight(); // 297mm
  const margin = 8;
  const imgW = pageW - margin * 2;
  const pxPerMm = canvas.width / imgW; // canvas pixels per mm of output
  const fullImgH = canvas.height / pxPerMm; // total height in mm
  const pageContentH = pageH - margin * 2;

  if (fullImgH <= pageContentH) {
    // Fits on a single page.
    const img = canvas.toDataURL('image/jpeg', 0.96);
    pdf.addImage(img, 'JPEG', margin, margin, imgW, fullImgH);
  } else {
    // Taller than one page: slice the canvas vertically across pages.
    let sourceY = 0;
    let page = 0;
    const sliceHpx = Math.floor(pageContentH * pxPerMm);

    while (sourceY < canvas.height) {
      const hpx = Math.min(sliceHpx, canvas.height - sourceY);
      const slice = document.createElement('canvas');
      slice.width = canvas.width;
      slice.height = hpx;
      slice
        .getContext('2d')
        .drawImage(canvas, 0, sourceY, canvas.width, hpx, 0, 0, canvas.width, hpx);

      const img = slice.toDataURL('image/jpeg', 0.96);
      if (page > 0) pdf.addPage();
      pdf.addImage(img, 'JPEG', margin, margin, imgW, hpx / pxPerMm);

      sourceY += hpx;
      page += 1;
    }
  }

  pdf.save(filename);
}
