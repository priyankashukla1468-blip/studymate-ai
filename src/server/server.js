
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('StudyMate AI Backend is Running!');
});

app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({
        error: 'Message is required'
      });
    }

    res.json({
      reply: `Your question is: ${message}. AI Assistant is ready for integration!`
    });

  } catch (error) {
    res.status(500).json({
      error: 'Something went wrong'
    });
  }
});

const PORT = 5000;

app.listen(PORT, () => {
  console.log(`StudyMate AI Backend running on port ${PORT}`);
});
