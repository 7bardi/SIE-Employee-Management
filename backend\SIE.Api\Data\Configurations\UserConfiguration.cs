using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SIE.Api.Models.Entities;

namespace SIE.Api.Data.Configurations;

public class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("Users", table =>
        {
            table.HasCheckConstraint("CK_Users_Role", "`Role` IN ('Admin','Manager','Employee')");
            table.HasCheckConstraint("CK_Users_EmailLowercase", "`Email` = LOWER(`Email`)");
        });

        builder.HasKey(u => u.Id);

        builder.Property(u => u.FirstName)
            .HasMaxLength(80)
            .IsRequired();

        builder.Property(u => u.LastName)
            .HasMaxLength(80)
            .IsRequired();

        builder.Property(u => u.Email)
            .HasMaxLength(190)
            .IsRequired();

        builder.Property(u => u.PasswordHash)
            .HasMaxLength(500)
            .IsRequired();

        builder.Property(u => u.Phone)
            .HasMaxLength(30);

        builder.Property(u => u.Role)
            .HasConversion<string>()
            .HasMaxLength(20)
            .IsRequired();

        builder.Property(u => u.IsActive)
            .HasDefaultValue(true)
            .IsRequired();

        builder.Property(u => u.CreatedAt)
            .HasColumnType("datetime(6)")
            .IsRequired();

        builder.Property(u => u.UpdatedAt)
            .HasColumnType("datetime(6)");

        builder.Property(u => u.LastLoginAt)
            .HasColumnType("datetime(6)");

        builder.HasIndex(u => u.Email)
            .IsUnique()
            .HasDatabaseName("UQ_Users_Email");

        builder.HasIndex(u => new { u.Role, u.IsActive })
            .HasDatabaseName("IX_Users_Role_IsActive");

        builder.HasIndex(u => u.DepartmentId)
            .HasDatabaseName("IX_Users_DepartmentId");

        builder.HasIndex(u => u.ManagerId)
            .HasDatabaseName("IX_Users_ManagerId");

        builder.HasIndex(u => new { u.LastName, u.FirstName })
            .HasDatabaseName("IX_Users_LastName_FirstName");

        builder.HasOne(u => u.Department)
            .WithMany(d => d.Users)
            .HasForeignKey(u => u.DepartmentId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(u => u.Manager)
            .WithMany(u => u.DirectReports)
            .HasForeignKey(u => u.ManagerId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}