const express = require('express');
const db = require('./database.js'); // Import our database
const { Parser } = require('json2csv');


const app = express();
const port = 3000;

// Middleware to parse form data
app.use(express.urlencoded({ extended: true }));
// Serve static files from the 'public' folder
app.use(express.static('public'));

// API ROUTE: Get all entries
app.get('/api/entries', (req, res) => {
    const sql = 'SELECT * FROM entries ORDER BY created_at DESC';
    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// API ROUTE: Create a new entry
app.post('/api/entries', (req, res) => {
    const { name,email, message } = req.body; //1.Get email from request body
    if (!name || !message) {
        return res.status(400).json({ error: 'Name and message are required.' });
    }
    // 2.Update SQL to include email and placeholder
    const sql = `INSERT INTO entries (name, email, message) VALUES (?, ?, ?)`;
    db.run(sql, [name, email, message], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ message: 'Entry created successfully!', id: this.lastID });
    });
});
app.get('/api/export-csv', (req, res) => {

    // 2. The SQL command to get all data, newest first.
    const sql = 'SELECT * FROM entries ORDER BY created_at DESC';

    // 3. Ask the database to run that SQL command.
    db.all(sql, [], (err, rows) => {
        // 4. If the database returns an error, send that error back.
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }

        // 5. If the query worked but there are no entries, send a message.
        if (rows.length === 0) {
            return res.status(404).send('No data available to export.');
        }

        // 6. If we have data, try to convert it to CSV.
        try {
            // 7. Define the columns for our CSV file.
            //    'label' is the nice header name you'll see in Excel.
            //    'value' is the property name from the database.
            const fields = [
                { label: 'ID', value: 'id' },
                { label: 'Name', value: 'name' },
                { label: 'Email', value: 'email' },
                { label: 'Message', value: 'message' },
                { label: 'Date & Time', value: 'created_at' }
            ];
            // 8. Create a "parser" object and tell it to use our column definitions.
            const parser = new Parser({ fields });
            // 9. Do the conversion! Pass the database rows (rows) to the parser.
            const csv = parser.parse(rows);

            // 10. These are the MOST IMPORTANT LINES.
            //     They tell the browser: "Hey, this isn't a web page, it's a file."
            res.setHeader('Content-Type', 'text/csv');
            //     This header tells the browser to DOWNLOAD the file and suggests a name.
            res.setHeader('Content-Disposition', 'attachment; filename="guestbook_entries.csv"');

            // 11. Finally, send the finished CSV string to the browser.
            res.send(csv);

        // 12. If something went wrong during the CSV conversion, catch the error.
        } catch (err) {
            console.error('Error generating CSV:', err);
            res.status(500).json({ error: 'Failed to generate CSV file.' })  
        }
        // ... your other API routes (get entries, post entries, export-csv) ...

// Serve the admin login page
app.get('/admin', (req, res) => {
    // This sends the admin.html file we just created
    res.sendFile(__dirname + '/public/admin.html');
});

// Serve a very basic admin dashboard page
app.get('/admin/dashboard', (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Admin Dashboard</title>
            <style>
                body { font-family: sans-serif; padding: 2rem; }
                h1 { color: #333; }
            </style>
        </head>
        <body>
            <h1>Admin Dashboard</h1>
            <p>Welcome to the admin area. This is a basic placeholder page.</p>
            <p><a href="/api/export-csv">📥 Export Data to CSV</a></p>
            <p><a href="/">← Back to Guestbook</a></p>
        </body>
        </html>
    `);
});
    });
});

// Start the server
app.listen(port, () => {
    console.log(`Digital guestbook server running at http://localhost:${port}`);
});