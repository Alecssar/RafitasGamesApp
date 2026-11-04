using RafitasGames.Infrastructure;
using RafitasGames.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddInfrastructure(builder.Configuration);

// Add services to the container.

builder.Services.AddControllers();

// CORS: permite que la app de escritorio (Electron) llame a la API.
// Solo se usa en desarrollo local.
builder.Services.AddCors(options =>
{
    options.AddPolicy("AppsLocales", politica => politica
        .AllowAnyOrigin()
        .AllowAnyHeader()
        .AllowAnyMethod());
});
// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();


// Carga manual de datos SOLO para desarrollo local.
// No se ejecuta en los inicios normales de la API.
if (app.Configuration.GetValue<bool>("SeedDevelopmentData"))
{
    if (!app.Environment.IsDevelopment())
        throw new InvalidOperationException(
            "La carga inicial de prueba solo se permite en Development.");

    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<RafitasGamesDbContext>();
    await DatosIniciales.CargarAsync(db);
    Console.WriteLine("Datos iniciales de desarrollo cargados correctamente.");
}



// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

if (app.Environment.IsDevelopment())
{
    app.UseCors("AppsLocales");
}

app.UseAuthorization();

app.MapControllers();

app.Run();
