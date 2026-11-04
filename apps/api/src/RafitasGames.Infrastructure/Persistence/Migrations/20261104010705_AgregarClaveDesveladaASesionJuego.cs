using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RafitasGames.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AgregarClaveDesveladaASesionJuego : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "ClaveDesvelada",
                table: "SesionJuego",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_SesionJuego_ClaveDesvelada",
                table: "SesionJuego",
                column: "ClaveDesvelada");

            migrationBuilder.AddForeignKey(
                name: "FK_SesionJuego_Desvelada_ClaveDesvelada",
                table: "SesionJuego",
                column: "ClaveDesvelada",
                principalTable: "Desvelada",
                principalColumn: "ClaveDesvelada",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_SesionJuego_Desvelada_ClaveDesvelada",
                table: "SesionJuego");

            migrationBuilder.DropIndex(
                name: "IX_SesionJuego_ClaveDesvelada",
                table: "SesionJuego");

            migrationBuilder.DropColumn(
                name: "ClaveDesvelada",
                table: "SesionJuego");
        }
    }
}
