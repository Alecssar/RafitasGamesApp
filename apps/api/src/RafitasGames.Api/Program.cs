using RafitasGames.Infrastructure;
using RafitasGames.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddInfrastructure(builder.Configuration);

// Add services to the container.

builder.Services.AddControllers();

// CORS: permite que la app de escritorio (Electron) llame a la API.
// Tambien sirve con la API en la nube.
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
// Swagger tambien en la nube, para revisar que la API esta arriba (/swagger).
app.UseSwagger();
app.UseSwaggerUI();

app.UseHttpsRedirection();

app.UseCors("AppsLocales");

app.UseAuthorization();

app.MapControllers();

app.Run();
