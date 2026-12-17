#!/bin/sh
cd "$(dirname "$0")"
python3 -c "
import os, sys
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

class RangeRequestHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def send_head(self):
        self._range = None
        if 'Range' not in self.headers:
            return super().send_head()
        path = self.translate_path(self.path)
        if not os.path.isfile(path):
            self.send_error(404, 'File not found')
            return None
        size = os.path.getsize(path)
        range_header = self.headers.get('Range').strip()
        if not range_header.startswith('bytes='):
            self.send_error(400, 'Bad Request')
            return None
        range_val = range_header[6:].split(',')[0].strip()
        parts = range_val.split('-')
        try:
            if parts[0] == '':
                start = max(0, size - int(parts[1]))
                end = size - 1
            elif len(parts) == 1 or parts[1] == '':
                start = int(parts[0])
                end = size - 1
            else:
                start = int(parts[0])
                end = min(int(parts[1]), size - 1)
        except ValueError:
            self.send_error(400, 'Bad Request')
            return None
        if start > end or start >= size:
            self.send_error(416, 'Requested Range Not Satisfiable')
            return None
        length = end - start + 1
        self._range = length
        ctype = self.guess_type(path)
        self.send_response(206, 'Partial Content')
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
        self.send_header('Content-Length', str(length))
        self.end_headers()
        f = open(path, 'rb')
        f.seek(start)
        return f

    def copyfile(self, source, outputfile):
        if getattr(self, '_range', None) is None:
            return super().copyfile(source, outputfile)
        remaining = self._range
        while remaining > 0:
            chunk = source.read(min(65536, remaining))
            if not chunk:
                break
            outputfile.write(chunk)
            remaining -= len(chunk)

class ReusableThreadingHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True

server_address = ('0.0.0.0', 8080)
httpd = ReusableThreadingHTTPServer(server_address, RangeRequestHandler)
print('Serving HTTP with byte-range support on port 8080...')
httpd.serve_forever()
"
