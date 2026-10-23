using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace RafitasGames.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ConfiguracionSistema",
                columns: table => new
                {
                    ClaveConfiguracion = table.Column<string>(type: "text", nullable: false),
                    Nombre = table.Column<string>(type: "text", nullable: false),
                    Valor = table.Column<string>(type: "text", nullable: false),
                    TipoDato = table.Column<string>(type: "text", nullable: false),
                    Descripcion = table.Column<string>(type: "text", nullable: true),
                    FechaUltimaModificacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ConfiguracionSistema", x => x.ClaveConfiguracion);
                });

            migrationBuilder.CreateTable(
                name: "Desvelada",
                columns: table => new
                {
                    ClaveDesvelada = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    NombreCliente = table.Column<string>(type: "text", nullable: false),
                    TelefonoCliente = table.Column<string>(type: "text", nullable: false),
                    FechaHoraProgramada = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    FechaHoraProgramadaOriginal = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    EstadoDesvelada = table.Column<string>(type: "text", nullable: false),
                    FechaRegistro = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Desvelada", x => x.ClaveDesvelada);
                });

            migrationBuilder.CreateTable(
                name: "EstadoApartado",
                columns: table => new
                {
                    ClaveEstadoApartado = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Nombre = table.Column<string>(type: "text", nullable: false),
                    FechaRegistro = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EstadoApartado", x => x.ClaveEstadoApartado);
                });

            migrationBuilder.CreateTable(
                name: "EstadoConsola",
                columns: table => new
                {
                    ClaveEstadoConsola = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Nombre = table.Column<string>(type: "text", nullable: false),
                    FechaRegistro = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EstadoConsola", x => x.ClaveEstadoConsola);
                });

            migrationBuilder.CreateTable(
                name: "Jornada",
                columns: table => new
                {
                    ClaveJornada = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    FechaHoraApertura = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    FechaHoraCierre = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    FondoInicial = table.Column<decimal>(type: "numeric", nullable: false),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Jornada", x => x.ClaveJornada);
                });

            migrationBuilder.CreateTable(
                name: "PrecioControlExtra",
                columns: table => new
                {
                    ClavePrecioControlExtra = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    PrecioPorControl = table.Column<decimal>(type: "numeric", nullable: false),
                    VigenciaDesde = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    VigenciaHasta = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    FechaRegistro = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PrecioControlExtra", x => x.ClavePrecioControlExtra);
                });

            migrationBuilder.CreateTable(
                name: "Rol",
                columns: table => new
                {
                    ClaveRol = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Nombre = table.Column<string>(type: "text", nullable: false),
                    ContraseniaHash = table.Column<string>(type: "text", nullable: false),
                    FechaRegistro = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Rol", x => x.ClaveRol);
                });

            migrationBuilder.CreateTable(
                name: "TipoArticulo",
                columns: table => new
                {
                    ClaveTipoArticulo = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Nombre = table.Column<string>(type: "text", nullable: false),
                    FechaRegistro = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TipoArticulo", x => x.ClaveTipoArticulo);
                });

            migrationBuilder.CreateTable(
                name: "TipoConsola",
                columns: table => new
                {
                    ClaveTipoConsola = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Nombre = table.Column<string>(type: "text", nullable: false),
                    FechaRegistro = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TipoConsola", x => x.ClaveTipoConsola);
                });

            migrationBuilder.CreateTable(
                name: "TipoServicio",
                columns: table => new
                {
                    ClaveTipoServicio = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Nombre = table.Column<string>(type: "text", nullable: false),
                    FechaRegistro = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TipoServicio", x => x.ClaveTipoServicio);
                });

            migrationBuilder.CreateTable(
                name: "Corte",
                columns: table => new
                {
                    ClaveCorte = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClaveJornada = table.Column<int>(type: "integer", nullable: false),
                    EfectivoEsperado = table.Column<decimal>(type: "numeric", nullable: false),
                    EfectivoContado = table.Column<decimal>(type: "numeric", nullable: false),
                    EfectivoFinalCaja = table.Column<decimal>(type: "numeric", nullable: true),
                    FechaHoraPrecorte = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    FechaHoraConfirmacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Corte", x => x.ClaveCorte);
                    table.ForeignKey(
                        name: "FK_Corte_Jornada_ClaveJornada",
                        column: x => x.ClaveJornada,
                        principalTable: "Jornada",
                        principalColumn: "ClaveJornada",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Retiro",
                columns: table => new
                {
                    ClaveRetiro = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClaveJornada = table.Column<int>(type: "integer", nullable: false),
                    MontoRetirado = table.Column<decimal>(type: "numeric", nullable: false),
                    Motivo = table.Column<string>(type: "text", nullable: false),
                    FechaHoraRetiro = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Retiro", x => x.ClaveRetiro);
                    table.ForeignKey(
                        name: "FK_Retiro_Jornada_ClaveJornada",
                        column: x => x.ClaveJornada,
                        principalTable: "Jornada",
                        principalColumn: "ClaveJornada",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ConteoEquipo",
                columns: table => new
                {
                    ClaveConteoEquipo = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClaveJornada = table.Column<int>(type: "integer", nullable: false),
                    ClaveTipoArticulo = table.Column<int>(type: "integer", nullable: false),
                    Cantidad = table.Column<int>(type: "integer", nullable: false),
                    TipoConteo = table.Column<string>(type: "text", nullable: false),
                    FechaRegistro = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ConteoEquipo", x => x.ClaveConteoEquipo);
                    table.ForeignKey(
                        name: "FK_ConteoEquipo_Jornada_ClaveJornada",
                        column: x => x.ClaveJornada,
                        principalTable: "Jornada",
                        principalColumn: "ClaveJornada",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ConteoEquipo_TipoArticulo_ClaveTipoArticulo",
                        column: x => x.ClaveTipoArticulo,
                        principalTable: "TipoArticulo",
                        principalColumn: "ClaveTipoArticulo",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Consola",
                columns: table => new
                {
                    ClaveConsola = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClaveTipoConsola = table.Column<int>(type: "integer", nullable: false),
                    ClaveEstadoConsola = table.Column<int>(type: "integer", nullable: false),
                    NumeroConsola = table.Column<int>(type: "integer", nullable: false),
                    FechaRegistro = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Consola", x => x.ClaveConsola);
                    table.ForeignKey(
                        name: "FK_Consola_EstadoConsola_ClaveEstadoConsola",
                        column: x => x.ClaveEstadoConsola,
                        principalTable: "EstadoConsola",
                        principalColumn: "ClaveEstadoConsola",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Consola_TipoConsola_ClaveTipoConsola",
                        column: x => x.ClaveTipoConsola,
                        principalTable: "TipoConsola",
                        principalColumn: "ClaveTipoConsola",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Promocion",
                columns: table => new
                {
                    ClavePromocion = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClaveTipoConsola = table.Column<int>(type: "integer", nullable: false),
                    DuracionHoras = table.Column<int>(type: "integer", nullable: false),
                    Precio = table.Column<decimal>(type: "numeric", nullable: false),
                    VigenciaDesde = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    VigenciaHasta = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    FechaRegistro = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Promocion", x => x.ClavePromocion);
                    table.ForeignKey(
                        name: "FK_Promocion_TipoConsola_ClaveTipoConsola",
                        column: x => x.ClaveTipoConsola,
                        principalTable: "TipoConsola",
                        principalColumn: "ClaveTipoConsola",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Tarifa",
                columns: table => new
                {
                    ClaveTarifa = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClaveTipoConsola = table.Column<int>(type: "integer", nullable: false),
                    ClaveTipoServicio = table.Column<int>(type: "integer", nullable: false),
                    Precio = table.Column<decimal>(type: "numeric", nullable: false),
                    VigenciaDesde = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    VigenciaHasta = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    FechaRegistro = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Tarifa", x => x.ClaveTarifa);
                    table.ForeignKey(
                        name: "FK_Tarifa_TipoConsola_ClaveTipoConsola",
                        column: x => x.ClaveTipoConsola,
                        principalTable: "TipoConsola",
                        principalColumn: "ClaveTipoConsola",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Tarifa_TipoServicio_ClaveTipoServicio",
                        column: x => x.ClaveTipoServicio,
                        principalTable: "TipoServicio",
                        principalColumn: "ClaveTipoServicio",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Apartado",
                columns: table => new
                {
                    ClaveApartado = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClaveConsola = table.Column<int>(type: "integer", nullable: false),
                    ClaveEstadoApartado = table.Column<int>(type: "integer", nullable: false),
                    NombreCliente = table.Column<string>(type: "text", nullable: false),
                    TelefonoCliente = table.Column<string>(type: "text", nullable: false),
                    FechaHoraReservada = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    FechaRegistro = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Apartado", x => x.ClaveApartado);
                    table.ForeignKey(
                        name: "FK_Apartado_Consola_ClaveConsola",
                        column: x => x.ClaveConsola,
                        principalTable: "Consola",
                        principalColumn: "ClaveConsola",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Apartado_EstadoApartado_ClaveEstadoApartado",
                        column: x => x.ClaveEstadoApartado,
                        principalTable: "EstadoApartado",
                        principalColumn: "ClaveEstadoApartado",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "DetalleDesvelada",
                columns: table => new
                {
                    ClaveDetalleDesvelada = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClaveDesvelada = table.Column<int>(type: "integer", nullable: false),
                    ClaveConsola = table.Column<int>(type: "integer", nullable: false),
                    ClaveTarifa = table.Column<int>(type: "integer", nullable: false),
                    CantidadPersonas = table.Column<int>(type: "integer", nullable: false),
                    PrecioPorPersonaAplicado = table.Column<decimal>(type: "numeric", nullable: false),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DetalleDesvelada", x => x.ClaveDetalleDesvelada);
                    table.ForeignKey(
                        name: "FK_DetalleDesvelada_Consola_ClaveConsola",
                        column: x => x.ClaveConsola,
                        principalTable: "Consola",
                        principalColumn: "ClaveConsola",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_DetalleDesvelada_Desvelada_ClaveDesvelada",
                        column: x => x.ClaveDesvelada,
                        principalTable: "Desvelada",
                        principalColumn: "ClaveDesvelada",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_DetalleDesvelada_Tarifa_ClaveTarifa",
                        column: x => x.ClaveTarifa,
                        principalTable: "Tarifa",
                        principalColumn: "ClaveTarifa",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "SesionJuego",
                columns: table => new
                {
                    ClaveSesionJuego = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClaveConsola = table.Column<int>(type: "integer", nullable: false),
                    ClaveJornada = table.Column<int>(type: "integer", nullable: false),
                    ClaveTarifa = table.Column<int>(type: "integer", nullable: true),
                    ClavePromocion = table.Column<int>(type: "integer", nullable: true),
                    ClavePrecioControlExtra = table.Column<int>(type: "integer", nullable: true),
                    ModalidadSesion = table.Column<string>(type: "text", nullable: false),
                    EstadoSesion = table.Column<string>(type: "text", nullable: false),
                    FechaHoraInicio = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    FechaHoraFin = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    DuracionContratadaMinutos = table.Column<int>(type: "integer", nullable: true),
                    TiempoPausadoMinutos = table.Column<int>(type: "integer", nullable: false),
                    FechaHoraInicioPausa = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    CantidadControles = table.Column<int>(type: "integer", nullable: false),
                    PrecioHoraAplicado = table.Column<decimal>(type: "numeric", nullable: true),
                    PrecioServicioAplicado = table.Column<decimal>(type: "numeric", nullable: true),
                    PrecioControlExtraAplicado = table.Column<decimal>(type: "numeric", nullable: true),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SesionJuego", x => x.ClaveSesionJuego);
                    table.ForeignKey(
                        name: "FK_SesionJuego_Consola_ClaveConsola",
                        column: x => x.ClaveConsola,
                        principalTable: "Consola",
                        principalColumn: "ClaveConsola",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SesionJuego_Jornada_ClaveJornada",
                        column: x => x.ClaveJornada,
                        principalTable: "Jornada",
                        principalColumn: "ClaveJornada",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SesionJuego_PrecioControlExtra_ClavePrecioControlExtra",
                        column: x => x.ClavePrecioControlExtra,
                        principalTable: "PrecioControlExtra",
                        principalColumn: "ClavePrecioControlExtra",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SesionJuego_Promocion_ClavePromocion",
                        column: x => x.ClavePromocion,
                        principalTable: "Promocion",
                        principalColumn: "ClavePromocion",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SesionJuego_Tarifa_ClaveTarifa",
                        column: x => x.ClaveTarifa,
                        principalTable: "Tarifa",
                        principalColumn: "ClaveTarifa",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Pago",
                columns: table => new
                {
                    ClavePago = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ClaveJornada = table.Column<int>(type: "integer", nullable: false),
                    ClaveSesionJuego = table.Column<int>(type: "integer", nullable: true),
                    ClaveDesvelada = table.Column<int>(type: "integer", nullable: true),
                    MontoPagado = table.Column<decimal>(type: "numeric", nullable: false),
                    MetodoPago = table.Column<string>(type: "text", nullable: false),
                    EstadoVerificacionTransferencia = table.Column<string>(type: "text", nullable: true),
                    FechaHoraPago = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Eliminado = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Pago", x => x.ClavePago);
                    table.ForeignKey(
                        name: "FK_Pago_Desvelada_ClaveDesvelada",
                        column: x => x.ClaveDesvelada,
                        principalTable: "Desvelada",
                        principalColumn: "ClaveDesvelada",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Pago_Jornada_ClaveJornada",
                        column: x => x.ClaveJornada,
                        principalTable: "Jornada",
                        principalColumn: "ClaveJornada",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Pago_SesionJuego_ClaveSesionJuego",
                        column: x => x.ClaveSesionJuego,
                        principalTable: "SesionJuego",
                        principalColumn: "ClaveSesionJuego",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Apartado_ClaveConsola",
                table: "Apartado",
                column: "ClaveConsola");

            migrationBuilder.CreateIndex(
                name: "IX_Apartado_ClaveEstadoApartado",
                table: "Apartado",
                column: "ClaveEstadoApartado");

            migrationBuilder.CreateIndex(
                name: "IX_Consola_ClaveEstadoConsola",
                table: "Consola",
                column: "ClaveEstadoConsola");

            migrationBuilder.CreateIndex(
                name: "IX_Consola_ClaveTipoConsola",
                table: "Consola",
                column: "ClaveTipoConsola");

            migrationBuilder.CreateIndex(
                name: "IX_ConteoEquipo_ClaveJornada",
                table: "ConteoEquipo",
                column: "ClaveJornada");

            migrationBuilder.CreateIndex(
                name: "IX_ConteoEquipo_ClaveTipoArticulo",
                table: "ConteoEquipo",
                column: "ClaveTipoArticulo");

            migrationBuilder.CreateIndex(
                name: "IX_Corte_ClaveJornada",
                table: "Corte",
                column: "ClaveJornada",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_DetalleDesvelada_ClaveConsola",
                table: "DetalleDesvelada",
                column: "ClaveConsola");

            migrationBuilder.CreateIndex(
                name: "IX_DetalleDesvelada_ClaveDesvelada",
                table: "DetalleDesvelada",
                column: "ClaveDesvelada");

            migrationBuilder.CreateIndex(
                name: "IX_DetalleDesvelada_ClaveTarifa",
                table: "DetalleDesvelada",
                column: "ClaveTarifa");

            migrationBuilder.CreateIndex(
                name: "IX_Pago_ClaveDesvelada",
                table: "Pago",
                column: "ClaveDesvelada");

            migrationBuilder.CreateIndex(
                name: "IX_Pago_ClaveJornada",
                table: "Pago",
                column: "ClaveJornada");

            migrationBuilder.CreateIndex(
                name: "IX_Pago_ClaveSesionJuego",
                table: "Pago",
                column: "ClaveSesionJuego");

            migrationBuilder.CreateIndex(
                name: "IX_Promocion_ClaveTipoConsola",
                table: "Promocion",
                column: "ClaveTipoConsola");

            migrationBuilder.CreateIndex(
                name: "IX_Retiro_ClaveJornada",
                table: "Retiro",
                column: "ClaveJornada");

            migrationBuilder.CreateIndex(
                name: "IX_SesionJuego_ClaveConsola",
                table: "SesionJuego",
                column: "ClaveConsola");

            migrationBuilder.CreateIndex(
                name: "IX_SesionJuego_ClaveJornada",
                table: "SesionJuego",
                column: "ClaveJornada");

            migrationBuilder.CreateIndex(
                name: "IX_SesionJuego_ClavePrecioControlExtra",
                table: "SesionJuego",
                column: "ClavePrecioControlExtra");

            migrationBuilder.CreateIndex(
                name: "IX_SesionJuego_ClavePromocion",
                table: "SesionJuego",
                column: "ClavePromocion");

            migrationBuilder.CreateIndex(
                name: "IX_SesionJuego_ClaveTarifa",
                table: "SesionJuego",
                column: "ClaveTarifa");

            migrationBuilder.CreateIndex(
                name: "IX_Tarifa_ClaveTipoConsola",
                table: "Tarifa",
                column: "ClaveTipoConsola");

            migrationBuilder.CreateIndex(
                name: "IX_Tarifa_ClaveTipoServicio",
                table: "Tarifa",
                column: "ClaveTipoServicio");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Apartado");

            migrationBuilder.DropTable(
                name: "ConfiguracionSistema");

            migrationBuilder.DropTable(
                name: "ConteoEquipo");

            migrationBuilder.DropTable(
                name: "Corte");

            migrationBuilder.DropTable(
                name: "DetalleDesvelada");

            migrationBuilder.DropTable(
                name: "Pago");

            migrationBuilder.DropTable(
                name: "Retiro");

            migrationBuilder.DropTable(
                name: "Rol");

            migrationBuilder.DropTable(
                name: "EstadoApartado");

            migrationBuilder.DropTable(
                name: "TipoArticulo");

            migrationBuilder.DropTable(
                name: "Desvelada");

            migrationBuilder.DropTable(
                name: "SesionJuego");

            migrationBuilder.DropTable(
                name: "Consola");

            migrationBuilder.DropTable(
                name: "Jornada");

            migrationBuilder.DropTable(
                name: "PrecioControlExtra");

            migrationBuilder.DropTable(
                name: "Promocion");

            migrationBuilder.DropTable(
                name: "Tarifa");

            migrationBuilder.DropTable(
                name: "EstadoConsola");

            migrationBuilder.DropTable(
                name: "TipoConsola");

            migrationBuilder.DropTable(
                name: "TipoServicio");
        }
    }
}
