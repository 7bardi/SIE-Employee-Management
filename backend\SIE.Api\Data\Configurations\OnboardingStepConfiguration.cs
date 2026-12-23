using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SIE.Api.Models.Entities;

namespace SIE.Api.Data.Configurations;

public class OnboardingStepConfiguration : IEntityTypeConfiguration<OnboardingStep>
{
    public void Configure(EntityTypeBuilder<OnboardingStep> builder)
    {
        builder.ToTable("OnboardingSteps", table =>
        {
            table.HasCheckConstraint("CK_OnboardingSteps_SortOrder", "`SortOrder` >= 0");
        });

        builder.HasKey(s => s.Id);

        builder.Property(s => s.Title)
            .HasMaxLength(150)
            .IsRequired();

        builder.Property(s => s.Description)
            .HasMaxLength(1000)
            .IsRequired();

        builder.Property(s => s.SortOrder)
            .IsRequired();

        builder.Property(s => s.IsActive)
            .HasDefaultValue(true)
            .IsRequired();

        builder.Property(s => s.CreatedAt)
            .HasColumnType("datetime(6)")
            .IsRequired();

        builder.HasIndex(s => s.Title)
            .IsUnique()
            .HasDatabaseName("UQ_OnboardingSteps_Title");

        builder.HasIndex(s => s.SortOrder)
            .HasDatabaseName("IX_OnboardingSteps_SortOrder");
    }
}