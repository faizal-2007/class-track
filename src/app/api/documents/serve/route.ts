import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { supabaseAdmin, isServerSupabaseConfigured } from '@/lib/supabaseServer';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const fileNameParam = searchParams.get('file') || searchParams.get('name') || '';
    const isDownload = searchParams.get('download') === 'true';

    if (!fileNameParam) {
      return new NextResponse('File parameter is required', { status: 400 });
    }

    const cleanName = path.basename(decodeURIComponent(fileNameParam));
    const publicDocsDir = path.join(process.cwd(), 'public', 'documents');

    // 1. Try resolving from local public/documents cache
    let foundBuffer: Buffer | null = null;
    let resolvedFileName = cleanName;

    if (fs.existsSync(/*turbopackIgnore: true*/ publicDocsDir)) {
      const candidates = [
        path.join(publicDocsDir, cleanName),
        path.join(publicDocsDir, cleanName.replace(/ /g, '_')),
        path.join(publicDocsDir, cleanName.replace(/_/g, ' ')),
      ];

      for (const candidate of candidates) {
        if (fs.existsSync(/*turbopackIgnore: true*/ candidate)) {
          foundBuffer = fs.readFileSync(/*turbopackIgnore: true*/ candidate);
          resolvedFileName = path.basename(candidate);
          break;
        }
      }

      // If not exact match, look for files ending with cleanName or containing base name
      if (!foundBuffer) {
        const files = fs.readdirSync(/*turbopackIgnore: true*/ publicDocsDir);
        const baseTarget = cleanName.replace(/^\d+_/, '').toLowerCase();
        const matched = files.find(f => {
          const lowerF = f.toLowerCase();
          return lowerF === baseTarget || lowerF.endsWith(`_${baseTarget}`) || lowerF.includes(baseTarget);
        });

        if (matched) {
          foundBuffer = fs.readFileSync(/*turbopackIgnore: true*/ path.join(publicDocsDir, matched));
          resolvedFileName = matched;
        }
      }
    }

    // 2. If not found locally, fetch from Supabase Storage
    if (!foundBuffer && isServerSupabaseConfigured && supabaseAdmin) {
      try {
        const { data: downloaded, error: dlErr } = await supabaseAdmin.storage
          .from('classtrack-program-structures')
          .download(cleanName);

        if (!dlErr && downloaded) {
          const arrayBuffer = await downloaded.arrayBuffer();
          foundBuffer = Buffer.from(arrayBuffer);
        } else {
          // List bucket to find matching file
          const { data: bucketFiles } = await supabaseAdmin.storage
            .from('classtrack-program-structures')
            .list();

          if (bucketFiles && bucketFiles.length > 0) {
            const baseTarget = cleanName.replace(/^\d+_/, '').toLowerCase();
            const matched = bucketFiles.find(f => {
              const lowerF = f.name.toLowerCase();
              return lowerF === baseTarget || lowerF.endsWith(`_${baseTarget}`) || lowerF.includes(baseTarget);
            });

            if (matched) {
              const { data: matchedDownload } = await supabaseAdmin.storage
                .from('classtrack-program-structures')
                .download(matched.name);

              if (matchedDownload) {
                const arrayBuffer = await matchedDownload.arrayBuffer();
                foundBuffer = Buffer.from(arrayBuffer);
                resolvedFileName = matched.name;
              }
            }
          }
        }

        // Cache downloaded file locally for subsequent instant responses
        if (foundBuffer) {
          try {
            await fs.promises.mkdir(publicDocsDir, { recursive: true });
            await fs.promises.writeFile(path.join(publicDocsDir, resolvedFileName), foundBuffer);
          } catch {
            // cache write failure non-blocking
          }
        }
      } catch (sbErr) {
        console.warn('Supabase document fetch warning:', sbErr);
      }
    }

    // 3. If file not found anywhere, return a clear user-friendly message
    if (!foundBuffer) {
      return new NextResponse(
        `<!DOCTYPE html>
        <html>
          <head>
            <title>Document Not Found - Class Track</title>
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background-color: #f8fafc; color: #1e293b; }
              .card { background: white; padding: 2rem; border-radius: 1rem; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); max-width: 480px; width: 90%; text-align: center; border: 1px solid #e2e8f0; }
              h1 { font-size: 1.25rem; font-weight: 700; color: #0f172a; margin-bottom: 0.5rem; }
              p { font-size: 0.875rem; color: #64748b; margin-bottom: 1.5rem; line-height: 1.5; }
              .btn { display: inline-block; background-color: #1e3a8a; color: white; padding: 0.625rem 1.25rem; border-radius: 0.5rem; text-decoration: none; font-size: 0.875rem; font-weight: 600; }
              .btn:hover { background-color: #172554; }
            </style>
          </head>
          <body>
            <div class="card">
              <h1>Document Not Found</h1>
              <p>The requested curriculum document <strong>${cleanName}</strong> could not be located in local storage or remote cloud archive.</p>
              <a href="/manager/subjects" class="btn">Return to Curriculum Manager</a>
            </div>
          </body>
        </html>`,
        {
          status: 404,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        }
      );
    }

    const safeDispositionName = resolvedFileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const dispositionType = isDownload ? 'attachment' : 'inline';

    return new NextResponse(new Uint8Array(foundBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${dispositionType}; filename="${safeDispositionName}"`,
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error: any) {
    console.error('Error serving document:', error);
    return new NextResponse('Internal error serving document', { status: 500 });
  }
}
