using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SIE.Api.Models.Entities;

namespace SIE.Api.Data.Configurations;

public class EmployeeOnboardingConfiguration : IEntityTypeConfiguration<EmployeeOnboarding>
{
    public void Configure(EntityTypeBuilder<EmployeeOnboarding> builder)
    {
        builder.ToTable("EmployeeOnboarding", table =>
        {
            table.HasCheckConstraint("CK_EmployeeOnboarding_Status", "`Status` IN ('Pending','InProgress','Completed')");
            table.HasCheckConstraint(
                "CK_EmployeeOnboarding_CompletionDate",
                "(`Status` = 'Completed' AND `CompletedAt` IS NOT NULL) OR (`Status` <> 'Completed' AND `CompletedAt` IS NULL)");
        });

        builder.HasKey(o => o.Id);

        builder.Property(o => o.Status)
            .HasConversion<string>()
            .HasMaxLength(20)
            .IsRequired();

        builder.Property(o => o.AssignedAt)
            .HasColumnType("datetime(6)")
            .IsRequired();

        builder.Property(o => o.CompletedAt)
            .HasColumnType("datetime(6)");

        builder.Property(o => o.UpdatedAt)
            .HasColumnType("datetime(6)");

        builder.HasIndex(o => new { o.EmployeeId, o.OnboardingStepId })
            .IsUnique()
            .HasDatabaseName("UQ_EmployeeOnboarding_Employee_Step");

        builder.HasIndex(o => new { o.EmployeeId, o.Status })
            .HasDatabaseName("IX_EmployeeOnboarding_EmployeeId_Status");

        builder.HasIndex(o => o.AssignedById)
            .HasDatabaseName("IX_EmployeeOnboarding_AssignedById");

        builder.HasOne(o => o.Employee)
            .WithMany(u => u.OnboardingItems)
            .HasForeignKey(o => o.EmployeeId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(o => o.OnboardingStep)
            .WithMany(s => s.EmployeeOnboardings)
            .HasForeignKey(o => o.OnboardingStepId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(o => o.AssignedBy)
            .WithMany(u => u.OnboardingAssignmentsMade)
            .HasForeignKey(o => o.AssignedById)
            .OnDelete(DeleteBehavior.Restrict);
    }
}