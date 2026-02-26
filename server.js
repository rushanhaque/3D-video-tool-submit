import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { runPipeline } from './src/pipeline.js';
import { config } from './src/config.js';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static('public'));
app.use('/output', express.static('output'));

let currentStatus = {
    isGenerating: false,
    progress: [],
    lastVideo: null,
};

// Start generation
app.post('/api/generate', async (req, res) => {
    if (currentStatus.isGenerating) {
        return res.status(400).json({ error: 'Generation already in progress' });
    }

    currentStatus.isGenerating = true;
    currentStatus.progress = [];

    res.json({ message: 'Generation started' });

    try {
        const result = await runPipeline((msg) => {
            console.log(`[Status] ${msg}`);
            currentStatus.progress.push({
                time: new Date().toLocaleTimeString(),
                message: msg
            });
        });
        currentStatus.lastVideo = 'output/final_video.mp4';
    } catch (error) {
        console.error('Pipeline failed:', error);
    } finally {
        currentStatus.isGenerating = false;
    }
});

// Get status
app.get('/api/status', (req, res) => {
    res.json(currentStatus);
});

// Download video
app.get('/api/download', (req, res) => {
    const videoPath = path.join(__dirname, 'output', 'final_video.mp4');
    if (fs.existsSync(videoPath)) {
        res.download(videoPath);
    } else {
        res.status(404).send('Video not found');
    }
});

app.listen(port, () => {
    console.log(`🚀 Server running at http://localhost:${port}`);
});
