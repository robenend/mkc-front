<?php
// For managed PHP hosting (DirectAdmin, cPanel): forwards /api requests to the backend, so the browser
// sees one site and sends the sign-in cookie. .htaccess sends /api/... here. Set the backend's address below.
const BACKEND = 'https://mkc-backend-sydj.onrender.com';

function fail(int $status, string $message): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode(['statusCode' => $status, 'message' => $message]);
    exit;
}

// Replies can hold private data: the web server must never keep a copy.
header('X-LiteSpeed-Cache-Control: no-cache');
header_remove('X-Powered-By');
ini_set('display_errors', '0');
set_time_limit(120);

$uri = $_SERVER['REQUEST_URI'] ?? '';
$path = (string) parse_url($uri, PHP_URL_PATH);
if (strpos($uri, '/api/v1/') !== 0 || strpos(rawurldecode($path), '..') !== false) {
    fail(404, 'Not found');
}
if (!function_exists('curl_init')) {
    fail(503, 'The PHP curl extension is not enabled on this hosting');
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$type = $_SERVER['CONTENT_TYPE'] ?? '';
$headers = ['Expect:'];
foreach ([
    'HTTP_ACCEPT' => 'Accept',
    'HTTP_ACCEPT_LANGUAGE' => 'Accept-Language',
    'HTTP_COOKIE' => 'Cookie',
    'HTTP_USER_AGENT' => 'User-Agent',
    'HTTP_X_REQUESTED_WITH' => 'X-Requested-With',
    'HTTP_IF_NONE_MATCH' => 'If-None-Match',
] as $key => $name) {
    if (isset($_SERVER[$key])) {
        $headers[] = $name . ': ' . $_SERVER[$key];
    }
}

$body = null;
if ($method !== 'GET' && $method !== 'HEAD') {
    if (stripos($type, 'multipart/form-data') === 0) {
        // PHP has already unpacked the upload, so pack it again.
        if (!$_POST && !$_FILES && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
            fail(413, 'That file is too large.');
        }
        $body = [];
        foreach ($_POST as $name => $value) {
            if (is_string($value)) {
                $body[$name] = $value;
            }
        }
        foreach ($_FILES as $name => $file) {
            if (is_array($file['error'])) {
                fail(400, 'Upload one file at a time');
            }
            if ($file['error'] === UPLOAD_ERR_INI_SIZE || $file['error'] === UPLOAD_ERR_FORM_SIZE) {
                fail(413, 'That file is too large.');
            }
            if ($file['error'] !== UPLOAD_ERR_OK) {
                fail(400, 'The file could not be uploaded. Please try again.');
            }
            $body[$name] = new CURLFile($file['tmp_name'], $file['type'], $file['name']);
        }
    } else {
        $body = (string) file_get_contents('php://input');
        $headers[] = 'Content-Type: ' . $type;
    }
}

$pass = ['content-type', 'content-disposition', 'content-security-policy', 'cache-control', 'etag', 'location', 'retry-after', 'set-cookie', 'x-content-type-options'];
$replyHeaders = [];
$curl = curl_init(BACKEND . $uri);
curl_setopt_array($curl, [
    CURLOPT_CUSTOMREQUEST => $method,
    CURLOPT_NOBODY => $method === 'HEAD',
    CURLOPT_HTTPHEADER => $headers,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_ENCODING => '',
    CURLOPT_CONNECTTIMEOUT => 20,
    CURLOPT_TIMEOUT => 100, // the free Render plan needs up to a minute to wake up
    CURLOPT_HEADERFUNCTION => function ($c, string $line) use (&$replyHeaders, $pass): int {
        if (strpos($line, 'HTTP/') === 0) {
            $replyHeaders = [];
        } elseif (in_array(strtolower(trim(strstr($line, ':', true) ?: '')), $pass, true)) {
            $replyHeaders[] = trim($line);
        }
        return strlen($line);
    },
]);
if ($body !== null) {
    curl_setopt($curl, CURLOPT_POSTFIELDS, $body);
}
$reply = curl_exec($curl);
if ($reply === false) {
    error_log('api-proxy: ' . curl_error($curl));
    fail(503, 'The server is not answering. Please try again in a minute.');
}
http_response_code((int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE));
foreach ($replyHeaders as $line) {
    header($line, false);
}
echo $reply;
