<?php
// Contact form endpoint. Sends visitor messages to the owner's inbox.
declare(strict_types=1);

const SITE_NAME = 'QodeForge';
const FROM_EMAIL = 'support@qodeforge.ir';   // must be a mailbox on this domain (SPF/DKIM friendly)
const TO_EMAIL = 'support@qodeforge.ir';   // support mailbox; it forwards to the owner's Gmail

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(int $code, array $body): never {
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(405, ['ok' => false, 'error' => 'method']);

$in = json_decode(file_get_contents('php://input') ?: '', true);
if (!is_array($in)) $in = $_POST;

// Honeypot: bots fill this hidden field.
if (!empty($in['website'])) respond(200, ['ok' => true]);

// Simple per-IP rate limit: 5 messages / 10 minutes.
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$rl = sys_get_temp_dir() . '/contact_rl_' . md5(SITE_NAME . $ip);
$hits = array_filter(
    is_file($rl) ? (array) json_decode((string) file_get_contents($rl), true) : [],
    fn($t) => is_int($t) && $t > time() - 600
);
if (count($hits) >= 5) respond(429, ['ok' => false, 'error' => 'rate']);

$clean = fn($v, int $max) => mb_substr(trim(preg_replace('/[\r\n]+/', ' ', (string) $v)), 0, $max);
$name = $clean($in['name'] ?? '', 100);
$email = $clean($in['email'] ?? '', 150);
$org = $clean($in['organization'] ?? '', 150);
$message = mb_substr(trim((string) ($in['message'] ?? '')), 0, 5000);

if ($name === '' || $message === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(422, ['ok' => false, 'error' => 'invalid']);
}

$subject = '=?UTF-8?B?' . base64_encode("[" . SITE_NAME . "] پیام جدید از $name") . '?=';
$body = "Site: " . SITE_NAME . "\nName: $name\nEmail: $email\n" . ($org ? "Organization: $org\n" : '')
      . "IP: $ip\n\n$message\n";
$headers = [
    'From: ' . SITE_NAME . ' <' . FROM_EMAIL . '>',
    "Reply-To: $name <$email>",
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'X-Mailer: PHP/' . PHP_VERSION,
];

$sent = mail(TO_EMAIL, $subject, $body, implode("\r\n", $headers), '-f' . FROM_EMAIL);
if (!$sent) respond(500, ['ok' => false, 'error' => 'send']);

$hits[] = time();
file_put_contents($rl, json_encode(array_values($hits)));
respond(200, ['ok' => true]);