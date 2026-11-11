# API de Rafitas Games para desplegar en la nube (Render).
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY . .
RUN dotnet publish src/RafitasGames.Api/RafitasGames.Api.csproj -c Release -o /app

FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=build /app .
# Las reglas del local (dia, 21:00, 9:00) usan la hora de Mexico.
ENV TZ=America/Mexico_City
ENV ASPNETCORE_ENVIRONMENT=Production
# Render indica el puerto en la variable PORT.
CMD ["sh", "-c", "dotnet RafitasGames.Api.dll --urls http://0.0.0.0:${PORT:-8080}"]
