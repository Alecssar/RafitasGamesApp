
using Microsoft.EntityFrameworkCore;

namespace RafitasGames.Infrastructure.Persistence
{
    public class RafitasGamesDbContext : DbContext
    {
        public RafitasGamesDbContext(
            DbContextOptions<RafitasGamesDbContext> options)
            : base(options)
        {
        }
    }
}
