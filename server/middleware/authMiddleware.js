import jwt from 'jsonwebtoken';

export default function (req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token) return res.status(401).json({ error: 'Access denied. No token provided.' });

  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is not set. Add it to your .env file and restart the server.');
    return res.status(500).json({ error: 'Server configuration error.' });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    res.status(403).json({ error: 'Invalid or expired token.' });
  }
}