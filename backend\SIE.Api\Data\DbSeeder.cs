using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SIE.Api.Data;
using SIE.Api.Models.Entities;
using SIE.Api.Models.Enums;

namespace SIE.Api.Data;

public class DbSeeder
{
    private readonly AppDbContext _db;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly IConfiguration _configuration;
    private readonly ILogger<DbSeeder> _logger;

    public DbSeeder(
        AppDbContext db,
        IPasswordHasher<User> passwordHasher,
        IConfiguration configuration,
        ILogger<DbSeeder> logger)
    {
        _db = db;
        _passwordHasher = passwordHasher;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task SeedAsync(CancellationToken cancellationToken = default)
    {
        await SeedReferenceDataAsync(cancellationToken);

        if (!_configuration.GetValue<bool>("Database:SeedDemoData"))
        {
            _logger.LogInformation("Demo data seeding is disabled.");
            return;
        }

        if (await _db.Users.AnyAsync(cancellationToken))
        {
            _logger.LogInformation("Users already exist; demo seeding skipped.");
            return;
        }

        await SeedDemoDataAsync(cancellationToken);
        _logger.LogInformation("Demo data seeded successfully.");
    }

    private async Task SeedReferenceDataAsync(CancellationToken cancellationToken)
    {
        if (!await _db.Departments.AnyAsync(cancellationToken))
        {
            _db.Departments.AddRange(
                new Department { Name = "Informatique", Description = "DÃ©veloppement, infrastructure et support technique." },
                new Department { Name = "Ressources Humaines", Description = "Recrutement, administration du personnel et intÃ©gration." },
                new Department { Name = "Commercial", Description = "Ventes, relation client et dÃ©veloppement commercial." },
                new Department { Name = "Finance", Description = "ComptabilitÃ©, contrÃ´le de gestion et finances." });

            await _db.SaveChangesAsync(cancellationToken);
        }

        if (!await _db.OnboardingSteps.AnyAsync(cancellationToken))
        {
            _db.OnboardingSteps.AddRange(
                new OnboardingStep
                {
                    Title = "Documents administratifs",
                    Description = "ComplÃ©ter le dossier administratif : contrat, piÃ¨ces d'identitÃ©, coordonnÃ©es bancaires et formulaires obligatoires.",
                    SortOrder = 1
                },
                new OnboardingStep
                {
                    Title = "Accueil et prÃ©sentation de Demo Organization",
                    Description = "DÃ©couvrir l'histoire, les valeurs, l'organisation et les interlocuteurs clÃ©s de Demo Organization.",
                    SortOrder = 2
                },
                new OnboardingStep
                {
                    Title = "PrÃ©sentation du dÃ©partement",
                    Description = "Rencontrer l'Ã©quipe et comprendre les missions, processus et outils du dÃ©partement.",
                    SortOrder = 3
                },
                new OnboardingStep
                {
                    Title = "Orientation au poste de travail",
                    Description = "Prendre connaissance des responsabilitÃ©s, objectifs et procÃ©dures liÃ©s au poste.",
                    SortOrder = 4
                },
                new OnboardingStep
                {
                    Title = "CrÃ©ation des comptes informatiques",
                    Description = "Activer la messagerie, l'accÃ¨s au rÃ©seau, les applications mÃ©tier et les droits nÃ©cessaires.",
                    SortOrder = 5
                },
                new OnboardingStep
                {
                    Title = "Consignes de sÃ©curitÃ©",
                    Description = "Lire et accepter la charte informatique, les rÃ¨gles de confidentialitÃ© et les consignes de sÃ©curitÃ©.",
                    SortOrder = 6
                },
                new OnboardingStep
                {
                    Title = "Formation technique initiale",
                    Description = "Suivre la formation de prise en main des technologies, outils et standards techniques de l'Ã©quipe.",
                    SortOrder = 7
                });

            await _db.SaveChangesAsync(cancellationToken);
        }
    }

    private async Task SeedDemoDataAsync(CancellationToken cancellationToken)
    {
        // Public portfolio-only credentials. Never reuse these outside fictional demo data.
        const string demoPassword = "Demo@12345!";

        var now = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(now);

        var it = await _db.Departments.SingleAsync(d => d.Name == "Informatique", cancellationToken);
        var hr = await _db.Departments.SingleAsync(d => d.Name == "Ressources Humaines", cancellationToken);

        var admin = CreateUser("Amine", "Ben Salah", "admin@example.com", demoPassword, UserRole.Admin, null, null, now);
        var managerIt = CreateUser("Leila", "Trabelsi", "manager@example.com", demoPassword, UserRole.Manager, it.Id, null, now);
        var managerHr = CreateUser("Karim", "Mansour", "rh.manager@example.com", demoPassword, UserRole.Manager, hr.Id, null, now);

        _db.Users.AddRange(admin, managerIt, managerHr);
        await _db.SaveChangesAsync(cancellationToken);

        var employee1 = CreateUser("Ahmed", "Khelifi", "employee@example.com", demoPassword, UserRole.Employee, it.Id, managerIt.Id, now);
        var employee2 = CreateUser("Sara", "Ben Amor", "employee2@example.com", demoPassword, UserRole.Employee, it.Id, managerIt.Id, now);
        var employee3 = CreateUser("Youssef", "Gharbi", "employee3@example.com", demoPassword, UserRole.Employee, it.Id, managerIt.Id, now);
        var employee4 = CreateUser("Nour", "El Abed", "employee4@example.com", demoPassword, UserRole.Employee, hr.Id, managerHr.Id, now);

        _db.Users.AddRange(employee1, employee2, employee3, employee4);
        await _db.SaveChangesAsync(cancellationToken);

        var activeSteps = await _db.OnboardingSteps
            .Where(s => s.IsActive)
            .OrderBy(s => s.SortOrder)
            .ToListAsync(cancellationToken);

        var employees = new[] { employee1, employee2, employee3, employee4 };
        var onboardingRecords = new List<EmployeeOnboarding>();

        foreach (var employee in employees)
        {
            var assignedBy = employee.ManagerId ?? admin.Id;
            foreach (var step in activeSteps)
            {
                onboardingRecords.Add(new EmployeeOnboarding
                {
                    EmployeeId = employee.Id,
                    OnboardingStepId = step.Id,
                    AssignedById = assignedBy,
                    Status = ProgressStatus.Pending,
                    AssignedAt = now.AddDays(-10)
                });
            }
        }

        _db.EmployeeOnboarding.AddRange(onboardingRecords);
        await _db.SaveChangesAsync(cancellationToken);

        CompleteOnboarding(onboardingRecords, employee1.Id, activeSteps, completedCount: 4, inProgressCount: 1, now);
        CompleteOnboarding(onboardingRecords, employee2.Id, activeSteps, completedCount: 2, inProgressCount: 1, now);
        CompleteOnboarding(onboardingRecords, employee4.Id, activeSteps, completedCount: 3, inProgressCount: 0, now);
        await _db.SaveChangesAsync(cancellationToken);

        var securityTask = new TaskItem
        {
            Title = "Formation sÃ©curitÃ© informatique",
            Description = "Suivre le module de sensibilisation Ã  la sÃ©curitÃ© : mots de passe, hameÃ§onnage, confidentialitÃ© des donnÃ©es et bonnes pratiques.",
            Priority = TaskPriority.High,
            CreatedById = managerIt.Id,
            CreatedAt = now.AddDays(-8)
        };

        var hrFolderTask = new TaskItem
        {
            Title = "ComplÃ©ter le dossier RH",
            Description = "Fournir les documents manquants et valider les informations administratives avec le service RH.",
            Priority = TaskPriority.Medium,
            CreatedById = managerIt.Id,
            CreatedAt = now.AddDays(-7)
        };

        var departmentMeetingTask = new TaskItem
        {
            Title = "Rencontrer le responsable de dÃ©partement",
            Description = "Organiser une rÃ©union de prÃ©sentation avec le responsable du dÃ©partement et prÃ©parer les questions liÃ©es au poste.",
            Priority = TaskPriority.Low,
            CreatedById = managerIt.Id,
            CreatedAt = now.AddDays(-9)
        };

        var handbookTask = new TaskItem
        {
            Title = "Lire le guide du collaborateur",
            Description = "Prendre connaissance du rÃ¨glement intÃ©rieur, des politiques internes et des avantages destinÃ©s aux collaborateurs Demo Organization.",
            Priority = TaskPriority.Medium,
            CreatedById = managerIt.Id,
            CreatedAt = now.AddDays(-5)
        };

        var workstationTask = new TaskItem
        {
            Title = "Configurer le poste de travail",
            Description = "Installer les outils nÃ©cessaires, vÃ©rifier les accÃ¨s et valider la configuration avec le support informatique.",
            Priority = TaskPriority.Urgent,
            CreatedById = managerIt.Id,
            CreatedAt = now.AddDays(-4)
        };

        _db.Tasks.AddRange(securityTask, hrFolderTask, departmentMeetingTask, handbookTask, workstationTask);
        await _db.SaveChangesAsync(cancellationToken);

        _db.EmployeeTasks.AddRange(
            Assignment(securityTask, employee1, managerIt, ProgressStatus.Completed, today.AddDays(5), now.AddDays(-8), now.AddDays(-4)),
            Assignment(securityTask, employee2, managerIt, ProgressStatus.InProgress, today.AddDays(5), now.AddDays(-8)),
            Assignment(securityTask, employee3, managerIt, ProgressStatus.Pending, today.AddDays(5), now.AddDays(-8)),

            Assignment(hrFolderTask, employee1, managerIt, ProgressStatus.Completed, today.AddDays(-1), now.AddDays(-7), now.AddDays(-3)),
            Assignment(hrFolderTask, employee2, managerIt, ProgressStatus.Pending, today.AddDays(2), now.AddDays(-7)),

            Assignment(departmentMeetingTask, employee2, managerIt, ProgressStatus.InProgress, today.AddDays(-2), now.AddDays(-9)),
            Assignment(departmentMeetingTask, employee3, managerIt, ProgressStatus.Pending, today.AddDays(-2), now.AddDays(-9)),

            Assignment(handbookTask, employee1, managerIt, ProgressStatus.InProgress, today.AddDays(7), now.AddDays(-5)),

            Assignment(workstationTask, employee1, managerIt, ProgressStatus.Completed, today.AddDays(1), now.AddDays(-4), now.AddDays(-2)),
            Assignment(workstationTask, employee3, managerIt, ProgressStatus.InProgress, today.AddDays(1), now.AddDays(-4)));

        await _db.SaveChangesAsync(cancellationToken);
    }

    private User CreateUser(
        string firstName,
        string lastName,
        string email,
        string password,
        UserRole role,
        int? departmentId,
        int? managerId,
        DateTime createdAt)
    {
        var user = new User
        {
            FirstName = firstName,
            LastName = lastName,
            Email = email.ToLowerInvariant(),
            Role = role,
            DepartmentId = departmentId,
            ManagerId = managerId,
            IsActive = true,
            CreatedAt = createdAt
        };

        user.PasswordHash = _passwordHasher.HashPassword(user, password);
        return user;
    }

    private static void CompleteOnboarding(
        IReadOnlyCollection<EmployeeOnboarding> records,
        int employeeId,
        IReadOnlyList<OnboardingStep> steps,
        int completedCount,
        int inProgressCount,
        DateTime now)
    {
        var employeeRecords = records
            .Where(r => r.EmployeeId == employeeId)
            .OrderBy(r => steps.First(s => s.Id == r.OnboardingStepId).SortOrder)
            .ToList();

        for (var i = 0; i < employeeRecords.Count; i++)
        {
            if (i < completedCount)
            {
                employeeRecords[i].Status = ProgressStatus.Completed;
                employeeRecords[i].CompletedAt = now.AddDays(-(completedCount - i + 1));
            }
            else if (i < completedCount + inProgressCount)
            {
                employeeRecords[i].Status = ProgressStatus.InProgress;
            }
        }
    }

    private static EmployeeTask Assignment(
        TaskItem task,
        User employee,
        User assignedBy,
        ProgressStatus status,
        DateOnly dueDate,
        DateTime assignedAt,
        DateTime? completedAt = null)
    {
        return new EmployeeTask
        {
            TaskId = task.Id,
            EmployeeId = employee.Id,
            AssignedById = assignedBy.Id,
            Status = status,
            DueDate = dueDate,
            AssignedAt = assignedAt,
            CompletedAt = status == ProgressStatus.Completed ? completedAt ?? DateTime.UtcNow : null
        };
    }
}