using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace SIE.Api.Data;

/// <summary>
/// Used only by the EF Core CLI. It lets migrations be generated without a live database
/// and without exposing the real development connection string to design-time tooling.
/// </summary>
public class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseMySql(
                "Server=localhost;Port=3306;Database=sitex_system;User=design_time;Password=design_time;",
                new MySqlServerVersion(new Version(8, 0, 46)))
            .Options;

        return new AppDbContext(options);
    }
}