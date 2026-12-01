<?php
declare(strict_types=1);

// Sends email through Brevo's web API (plain HTTPS).
// Render's free plan blocks normal SMTP ports, so we don't use SMTP.

final class Mailer
{
    public static function isConfigured(): bool
    {
        return env('BREVO_API_KEY') !== null;
    }

    public static function send(string $toEmail, string $toName, string $subject, string $html): bool
    {
        if (!self::isConfigured()) {
            return false;
        }

        $ch = curl_init('https://api.brevo.com/v3/smtp/email');
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 15,
            CURLOPT_HTTPHEADER     => [
                'accept: application/json',
                'content-type: application/json',
                'api-key: ' . env('BREVO_API_KEY'),
            ],
            CURLOPT_POSTFIELDS     => json_encode([
                'sender'      => ['name' => env('MAIL_FROM_NAME', 'Pawfect'), 'email' => env('MAIL_FROM_EMAIL')],
                'to'          => [['email' => $toEmail, 'name' => $toName]],
                'subject'     => $subject,
                'htmlContent' => $html,
            ]),
        ]);

        // Windows PHP often has no list of trusted certificates. If the log says
        // "SSL certificate problem", download cacert.pem and put its path in CURL_CA_BUNDLE.
        if (env('CURL_CA_BUNDLE') !== null) {
            curl_setopt($ch, CURLOPT_CAINFO, env('CURL_CA_BUNDLE'));
        }

        $response  = curl_exec($ch);
        $status    = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlError = curl_error($ch);
        curl_close($ch);

        if ($status < 200 || $status >= 300) {
            // this line appears in the PHP window (or Render > Logs) and tells you the real reason
            error_log('Brevo email FAILED: HTTP ' . $status
                . ($curlError !== '' ? ' | curl: ' . $curlError : '')
                . (is_string($response) && $response !== '' ? ' | Brevo says: ' . substr($response, 0, 300) : ''));
            return false;
        }
        return true;
    }
}
