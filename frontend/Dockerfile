# UAGRM FoodMap — Imagen del frontend (React + Vite) para DESARROLLO.
# Node 24 LTS cumple el requisito de Vite 8 (^20.19 || >=22.12).
FROM node:24-trixie-slim

WORKDIR /app

# Instalar dependencias exactamente según package-lock.json (npm ci).
# Se instalan dentro del contenedor porque algunas dependencias (Vite, Tailwind)
# incluyen binarios nativos específicos del sistema operativo.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 5173

# --host 0.0.0.0 permite acceder al servidor de Vite desde fuera del contenedor.
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
