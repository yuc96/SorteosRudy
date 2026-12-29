FROM oven/bun:1.5

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .
RUN bun --bun next build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["bun", "--bun", "next", "start", "-H", "0.0.0.0", "-p", "3000"]
