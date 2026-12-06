using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Système_de_Monitoring_IoT.Models.Entities;

namespace Système_de_Monitoring_IoT.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var dbContext = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

        string[] roles = ["Admin", "User"];
        foreach (var role in roles)
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                await roleManager.CreateAsync(new IdentityRole(role));
            }
        }

        const string adminEmail = "admin@iotmonitor.local";
        if (await userManager.FindByEmailAsync(adminEmail) is null)
        {
            var admin = new ApplicationUser
            {
                UserName = adminEmail,
                Email = adminEmail,
                FullName = "System Administrator",
                EmailConfirmed = true
            };
            var result = await userManager.CreateAsync(admin, "Admin123!");
            if (result.Succeeded)
            {
                await userManager.AddToRoleAsync(admin, "Admin");
            }
        }

        const string userEmail = "user@iotmonitor.local";
        if (await userManager.FindByEmailAsync(userEmail) is null)
        {
            var standardUser = new ApplicationUser
            {
                UserName = userEmail,
                Email = userEmail,
                FullName = "Site Operator",
                EmailConfirmed = true
            };
            var result = await userManager.CreateAsync(standardUser, "User123!");
            if (result.Succeeded)
            {
                await userManager.AddToRoleAsync(standardUser, "User");
            }
        }

        if (!await dbContext.Locations.AnyAsync())
        {
            dbContext.Locations.AddRange(
                new Location
                {
                    Name = "Paris Cold Storage A",
                    Description = "Pharmaceutical cold storage facility",
                    Latitude = 48.8566,
                    Longitude = 2.3522,
                    ToleranceRadiusMeters = 250,
                    MinTemperature = 2.0,
                    MaxTemperature = 8.0,
                    MinHumidity = 35.0,
                    MaxHumidity = 65.0
                },
                new Location
                {
                    Name = "Lyon Data Center B",
                    Description = "Main server room",
                    Latitude = 45.7640,
                    Longitude = 4.8357,
                    ToleranceRadiusMeters = 150,
                    MinTemperature = 18.0,
                    MaxTemperature = 25.0,
                    MinHumidity = 40.0,
                    MaxHumidity = 60.0
                }
            );
            await dbContext.SaveChangesAsync();
        }
    }
}
