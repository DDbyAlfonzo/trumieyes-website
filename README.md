# trumieyes.co.za: new home page

Plain HTML, CSS and JavaScript. No build step, database or server code. It runs on any web host.

## To put it live
1. Back up the WordPress files and database.
2. Upload everything in this folder (except this README) to the web root, served over HTTPS.
3. Redirect the old portfolio addresses (301):

| Old | New |
| --- | --- |
| `/?page_id=166` | `/#weddings` |
| `/?page_id=184` | `/#banquets` |
| `/?page_id=196` | `/#portraits` |

   Apache (`.htaccess`):

       RewriteEngine On
       RewriteCond %{QUERY_STRING} ^page_id=166
       RewriteRule ^$ /?#weddings [R=301,NE,L]
       RewriteCond %{QUERY_STRING} ^page_id=184
       RewriteRule ^$ /?#banquets [R=301,NE,L]
       RewriteCond %{QUERY_STRING} ^page_id=196
       RewriteRule ^$ /?#portraits [R=301,NE,L]

4. Leave the domain's MX and other mail records as they are, so email keeps working.


## Header photos
Five photos take turns behind the mark, 4.5 seconds each. They are the `.slide` blocks near the top of
`index.html`. `data-x` and `data-y` set the point that sits behind the mark's centre pillar (0 to 1), and
the text colour adjusts to each photo by itself.

## Before launch
- Photos in `img/` are preview copies, up to 1340px wide. Replace them with exports from the
  originals, keeping the file names and proportions (long edge about 2400px for `-1400`).
- Enquiries open WhatsApp on +27 83 976 6522. No form data is stored or emailed.
- "Client sign in" goes to https://tru-mi-eyes.vercel.app/login. Change it in `index.html` (3 places)
  if the portal moves to its own address.
