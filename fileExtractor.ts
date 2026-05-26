declare global {
  interface Window {
    pdfjsLib: any;
    mammoth: any;
    JSZip: any;
  }
}

// Convert a binary arrayBuffer to pure readable string
export async function extractTextFromFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  const buf = await file.arrayBuffer();

  // ─── 1. Word Document (.docx) ───
  if (name.endsWith('.docx')) {
    try {
      if (window.mammoth) {
        const res = await window.mammoth.extractRawText({ arrayBuffer: buf });
        if (res.value && res.value.trim().length > 10) {
          return res.value;
        }
      }
    } catch (err) {
      console.error('Word extraction failed', err);
    }
  }

  // ─── 2. PDF Document (.pdf) ───
  if (name.endsWith('.pdf')) {
    try {
      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
        const pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          const strings = content.items.map((item: any) => item.str);
          fullText += strings.join(' ') + '\n';
        }
        if (fullText.trim().length > 10) {
          return fullText;
        }
      }
    } catch (err) {
      console.error('PDF extraction failed', err);
    }
  }

  // ─── 3. PowerPoint Document (.pptx) ───
  if (name.endsWith('.pptx')) {
    try {
      if (window.JSZip) {
        const zip = await window.JSZip.loadAsync(buf);
        let slidesText = '';
        // Extract all text from slides
        for (const filename of Object.keys(zip.files)) {
          if (filename.startsWith('ppt/slides/slide') && filename.endsWith('.xml')) {
            const xmlText = await zip.files[filename].async('text');
            // Extract text inside <a:t> nodes
            const matches = xmlText.match(/<a:t>([^<]+)<\/a:t>/g);
            if (matches) {
              const textContent = matches.map((m: string) => m.replace(/<\/?a:t>/g, '')).join(' ');
              slidesText += textContent + '\n';
            }
          }
        }
        if (slidesText.trim().length > 10) {
          return slidesText;
        }
      }
    } catch (err) {
      console.error('PowerPoint extraction failed', err);
    }
  }

  // ─── 4. Plain text fallback ───
  try {
    const decoder = new TextDecoder('utf-8');
    const txt = decoder.decode(buf);
    // clean ASCII to text
    return txt.replace(/[^\x20-\x7E\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim();
  } catch (err) {
    return `Uploaded file: ${file.name}. Size: ${(file.size / 1024).toFixed(1)} KB.`;
  }
}
