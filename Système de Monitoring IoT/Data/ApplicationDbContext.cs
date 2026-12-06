using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Système_de_Monitoring_IoT.Models.Entities;

namespace Système_de_Monitoring_IoT.Data;

public class ApplicationDbContext : IdentityDbContext<ApplicationUser>
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
    {
    }

    public DbSet<Location> Locations => Set<Location>();
    public DbSet<SensorReading> SensorReadings => Set<SensorReading>();
    public DbSet<Alert> Alerts => Set<Alert>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<Location>(entity =>
        {
            entity.HasIndex(l => l.Name);
        });

        builder.Entity<SensorReading>(entity =>
        {
            entity.HasIndex(r => new { r.LocationId, r.RecordedAt });
            entity.HasOne(r => r.Location)
                .WithMany(l => l.SensorReadings)
                .HasForeignKey(r => r.LocationId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<Alert>(entity =>
        {
            entity.HasIndex(a => new { a.LocationId, a.IsRead, a.CreatedAt });
            entity.HasOne(a => a.Location)
                .WithMany(l => l.Alerts)
                .HasForeignKey(a => a.LocationId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
