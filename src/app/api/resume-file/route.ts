import { NextRequest, NextResponse } from 'next/server';
import { extractText, getDocumentProxy } from 'unpdf';
import mammoth from 'mammoth';
import { getAuthUser } from '@/lib/subscription/auth-helpers';
import { rateLimit } from '@/lib/rate-limit';

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_CHARS = 20_000;

/**
 * POST /api/resume-file (multipart, field "file") — the text of a resume the
 * user picked on their computer (PDF, Word .docx or .txt), for the ATS checker
 * and resume review. The file is read in memory and never stored.
 */
export async function POST(request: NextRequest) {
  const auth = await getAuthUser(request);
  if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  if (!(await rateLimit(`resume-file:${auth.userId}`, { maxRequests: 20, windowMs: 60_000 })).success) {
    return NextResponse.json({ success: false, error: 'rate_limited' }, { status: 429 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return NextResponse.json({ success: false, error: 'no_file' }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ success: false, error: 'too_large' }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const name = file.name.toLowerCase();
  // Trust the file's content, not only its name
  const isPdf = bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46; // %PDF
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b; // PK: .docx is a zip

  let text = '';
  try {
    if (isPdf) {
      const pdf = await getDocumentProxy(bytes);
      text = (await extractText(pdf, { mergePages: true })).text;
    } else if (isZip && name.endsWith('.docx')) {
      text = (await mammoth.extractRawText({ buffer: Buffer.from(bytes) })).value;
    } else if (name.endsWith('.txt') && !bytes.includes(0)) {
      text = new TextDecoder().decode(bytes);
    } else {
      return NextResponse.json({ success: false, error: 'unsupported_type' }, { status: 415 });
    }
  } catch (error) {
    console.error('Resume file read failed:', error instanceof Error ? error.message : error);
    return NextResponse.json({ success: false, error: 'unreadable' }, { status: 422 });
  }

  text = text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_CHARS);
  // A scanned PDF is only pictures: there is no text to read
  if (text.length < 50) return NextResponse.json({ success: false, error: 'no_text' }, { status: 422 });
  return NextResponse.json({ success: true, text });
}
