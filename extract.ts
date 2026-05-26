import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

/**
 * Extract text from a file buffer based on file extension.
 * Supports: .pdf, .docx, .txt/.text
 * For .pptx: returns a clear error message.
 */
export async function extractText(buffer: Buffer, ext: string): Promise<string> {
  switch (ext) {
    case '.pdf': {
      const data = await pdfParse(buffer);
      const text = data.text || '';
      if (text.trim().length < 20) {
        throw new Error('PDF contains insufficient extractable text. It may be image-based.');
      }
      return text;
    }

    case '.docx': {
      const result = await mammoth.extractRawText({ buffer });
      const text = result.value || '';
      if (text.trim().length < 20) {
        throw new Error('DOCX contains insufficient text.');
      }
      return text;
    }

    case '.txt':
    case '.text': {
      return buffer.toString('utf-8');
    }

    case '.pptx':
    case '.ppt': {
      throw new Error(
        'PowerPoint (.pptx) text extraction is not supported server-side. Please save slides as PDF or paste the slide notes directly.'
      );
    }

    default: {
      throw new Error(`Unsupported file format: ${ext}. Supported: .pdf, .docx, .txt`);
    }
  }
}
