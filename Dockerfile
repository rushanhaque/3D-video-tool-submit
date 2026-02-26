# Use Node.js LTS
FROM node:20@sha256:cb7cd40ba6483f37f791e1a9676097c73fa09ca4c474d21faad0f01543dae127

# Install system dependencies: FFmpeg and Python
RUN apt-get update && apt-get install -y \
    ffmpeg \
    python3 \
    python3-pip \
    && rm -rf /var/lib/apt/lists/*

# Install Edge-TTS via pip
RUN pip3 install edge-tts --break-system-packages

# Set working directory
WORKDIR /app

# Copy package.json and install dependencies
COPY package*.json ./
RUN npm install

# Copy the rest of the application
COPY . .

# Expose the port for the web UI
EXPOSE 3000

# Start the server
CMD ["node", "server.js"]
