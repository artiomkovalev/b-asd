FROM oven/bun:1 as base
WORKDIR /app

COPY package.json bun.lockb* ./
RUN bun install

COPY tsconfig.json ./
COPY src/ ./src/

EXPOSE 4556

CMD ["bun", "run", "src/index.ts"]
