const express = require('express');

const app = express();
const port = process.env.PORT || 8080;

app.get('/', (req, res) => {
  console.log(`${req.method} ${req.url}`);
  res.send(process.env.GREETING || 'Halo dari Rakitin');
});

app.listen(port, () => {
  console.log(`Listening on port ${port}`);
});
