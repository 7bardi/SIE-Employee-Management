using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SIE.Api.Models.Entities;

namespace SIE.Api.Data.Configurations;

public class EmployeeTaskConfiguration : IEntityTypeConfiguration<EmployeeTask>
{
    public void Configure(EntityTypeBuilder<EmployeeTask> builder)
    {
        builder.ToTable("EmployeeTasks", table =>
        {
            table.HasCheckConstraint("CK_EmployeeTasks_Status", "`Status` IN ('Pending','InProgress','Completed')");
            table.HasCheckConstraint(
                "CK_EmployeeTasks_CompletionDate",
                "(`Status` = 'Completed' AND `CompletedAt` IS NOT NULL) OR (`Status` <> 'Completed' AND `CompletedAt` IS NULL)");
        });

        builder.HasKey(a => a.Id);

        builder.Property(a => a.Status)
            .HasConversion<string>()
            .HasMaxLength(20)
            .IsRequired();

        builder.Property(a => a.DueDate)
            .HasColumnType("date")
            .IsRequired();

        builder.Property(a => a.AssignedAt)
            .HasColumnType("datetime(6)")
            .IsRequired();

        builder.Property(a => a.CompletedAt)
            .HasColumnType("datetime(6)");

        builder.Property(a => a.UpdatedAt)
            .HasColumnType("datetime(6)");

        builder.HasIndex(a => new { a.TaskId, a.EmployeeId })
            .IsUnique()
            .HasDatabaseName("UQ_EmployeeTasks_Task_Employee");

        builder.HasIndex(a => new { a.EmployeeId, a.Status })
            .HasDatabaseName("IX_EmployeeTasks_EmployeeId_Status");

        builder.HasIndex(a => new { a.Status, a.DueDate })
            .HasDatabaseName("IX_EmployeeTasks_Status_DueDate");

        builder.HasIndex(a => a.AssignedById)
            .HasDatabaseName("IX_EmployeeTasks_AssignedById");

        builder.HasOne(a => a.Task)
            .WithMany(t => t.Assignments)
            .HasForeignKey(a => a.TaskId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(a => a.Employee)
            .WithMany(u => u.TaskAssignments)
            .HasForeignKey(a => a.EmployeeId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(a => a.AssignedBy)
            .WithMany(u => u.TaskAssignmentsMade)
            .HasForeignKey(a => a.AssignedById)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

[executed on device: DESKTOP-TD8JMQT (865db633-f4e4-46e9-802f-9f8111e52dd4)]