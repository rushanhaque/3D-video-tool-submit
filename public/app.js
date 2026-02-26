const generateBtn = document.getElementById('generate-btn');
const btnText = generateBtn.querySelector('.btn-text');
const loader = document.getElementById('main-loader');
const statusCard = document.getElementById('status-card');
const progressLog = document.getElementById('progress-log');
const resultCard = document.getElementById('result-card');
const videoPlayer = document.getElementById('final-video');

let pollingInterval = null;

generateBtn.addEventListener('click', async () => {
    try {
        setGeneratingState(true);
        const response = await fetch('/api/generate', { method: 'POST' });
        if (!response.ok) throw new Error('Generation failed to start');

        startPolling();
    } catch (error) {
        alert('Error: ' + error.message);
        setGeneratingState(false);
    }
});

function setGeneratingState(isGenerating) {
    if (isGenerating) {
        generateBtn.disabled = true;
        btnText.classList.add('hidden');
        loader.style.display = 'flex';
        statusCard.classList.remove('hidden');
        resultCard.classList.add('hidden');
        progressLog.innerHTML = '';
    } else {
        generateBtn.disabled = false;
        btnText.classList.remove('hidden');
        loader.style.display = 'none';
    }
}

function startPolling() {
    if (pollingInterval) clearInterval(pollingInterval);

    pollingInterval = setInterval(async () => {
        try {
            const response = await fetch('/api/status');
            const data = await response.json();

            updateProgress(data.progress);

            if (!data.isGenerating) {
                clearInterval(pollingInterval);
                setGeneratingState(false);
                if (data.lastVideo) {
                    showResult(data.lastVideo);
                }
            }
        } catch (error) {
            console.error('Polling error:', error);
        }
    }, 2000);
}

function updateProgress(logs) {
    const currentCount = progressLog.children.length;
    if (logs.length > currentCount) {
        const newLogs = logs.slice(currentCount);
        newLogs.forEach(log => {
            const p = document.createElement('p');
            p.innerHTML = `<span>[${log.time}]</span> ${log.message}`;
            progressLog.appendChild(p);
        });
        progressLog.scrollTop = progressLog.scrollHeight;
    }
}

function showResult(videoUrl) {
    resultCard.classList.remove('hidden');
    videoPlayer.src = videoUrl + '?t=' + Date.now();
    videoPlayer.load();
    videoPlayer.play();
}

// Check initial status on load
async function checkStatus() {
    const response = await fetch('/api/status');
    const data = await response.json();
    if (data.isGenerating) {
        setGeneratingState(true);
        startPolling();
    } else if (data.lastVideo) {
        updateProgress(data.progress);
        statusCard.classList.remove('hidden');
        showResult(data.lastVideo);
    }
}

checkStatus();
