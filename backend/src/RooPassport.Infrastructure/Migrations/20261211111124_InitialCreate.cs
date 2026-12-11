using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace RooPassport.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "event_listings",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "text", nullable: false),
                    kind = table.Column<string>(type: "text", nullable: false),
                    start_date = table.Column<DateOnly>(type: "date", nullable: false),
                    end_date = table.Column<DateOnly>(type: "date", nullable: false),
                    start_time = table.Column<TimeOnly>(type: "time without time zone", nullable: true),
                    end_time = table.Column<TimeOnly>(type: "time without time zone", nullable: true),
                    venue = table.Column<string>(type: "text", nullable: false),
                    listing_url = table.Column<string>(type: "text", nullable: false),
                    cover_url = table.Column<string>(type: "text", nullable: true),
                    cover_background = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_event_listings", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "postings",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    event_name = table.Column<string>(type: "text", nullable: false),
                    host = table.Column<string>(type: "text", nullable: false),
                    date = table.Column<DateOnly>(type: "date", nullable: true),
                    listing_url = table.Column<string>(type: "text", nullable: true),
                    meet_time = table.Column<TimeOnly>(type: "time without time zone", nullable: false),
                    hours = table.Column<double>(type: "double precision", nullable: false),
                    prioritise_first_timers = table.Column<bool>(type: "boolean", nullable: false),
                    mlai_members_only = table.Column<bool>(type: "boolean", nullable: false),
                    weights_availability = table.Column<int>(type: "integer", nullable: false),
                    weights_briefing = table.Column<int>(type: "integer", nullable: false),
                    weights_experience = table.Column<int>(type: "integer", nullable: false),
                    weights_fairness = table.Column<int>(type: "integer", nullable: false),
                    weights_fit = table.Column<int>(type: "integer", nullable: false),
                    weights_reliability = table.Column<int>(type: "integer", nullable: false),
                    published_relay = table.Column<string>(type: "jsonb", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_postings", x => x.id);
                    table.CheckConstraint("ck_postings_weights_availability", "weights_availability BETWEEN 0 AND 50");
                    table.CheckConstraint("ck_postings_weights_briefing", "weights_briefing BETWEEN 0 AND 50");
                    table.CheckConstraint("ck_postings_weights_experience", "weights_experience BETWEEN 0 AND 50");
                    table.CheckConstraint("ck_postings_weights_fairness", "weights_fairness BETWEEN 0 AND 50");
                    table.CheckConstraint("ck_postings_weights_fit", "weights_fit BETWEEN 0 AND 50");
                    table.CheckConstraint("ck_postings_weights_reliability", "weights_reliability BETWEEN 0 AND 50");
                });

            migrationBuilder.CreateTable(
                name: "role_templates",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "text", nullable: false),
                    meeting_place = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_role_templates", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "users",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    email = table.Column<string>(type: "text", nullable: false),
                    name = table.Column<string>(type: "text", nullable: false),
                    role = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_users", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "posting_slots",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    posting_id = table.Column<Guid>(type: "uuid", nullable: false),
                    position = table.Column<int>(type: "integer", nullable: false),
                    label = table.Column<string>(type: "text", nullable: false),
                    start_time = table.Column<TimeOnly>(type: "time without time zone", nullable: false),
                    end_time = table.Column<TimeOnly>(type: "time without time zone", nullable: false),
                    is_main = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_posting_slots", x => x.id);
                    table.ForeignKey(
                        name: "fk_posting_slots_postings_posting_id",
                        column: x => x.posting_id,
                        principalTable: "postings",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "posting_tasks",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    posting_id = table.Column<Guid>(type: "uuid", nullable: false),
                    position = table.Column<int>(type: "integer", nullable: false),
                    role_name = table.Column<string>(type: "text", nullable: false),
                    title = table.Column<string>(type: "text", nullable: false),
                    summary = table.Column<string>(type: "text", nullable: false),
                    skill = table.Column<string>(type: "text", nullable: false),
                    gate = table.Column<string>(type: "text", nullable: false),
                    duties = table.Column<string[]>(type: "text[]", nullable: false),
                    meeting_place = table.Column<string>(type: "text", nullable: false),
                    seats = table.Column<int>(type: "integer", nullable: false),
                    scenarios = table.Column<string>(type: "jsonb", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_posting_tasks", x => x.id);
                    table.CheckConstraint("ck_posting_tasks_seats", "seats >= 1");
                    table.ForeignKey(
                        name: "fk_posting_tasks_postings_posting_id",
                        column: x => x.posting_id,
                        principalTable: "postings",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "role_template_tasks",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    role_template_id = table.Column<Guid>(type: "uuid", nullable: false),
                    position = table.Column<int>(type: "integer", nullable: false),
                    title = table.Column<string>(type: "text", nullable: false),
                    summary = table.Column<string>(type: "text", nullable: false),
                    skill = table.Column<string>(type: "text", nullable: false),
                    gate = table.Column<string>(type: "text", nullable: false),
                    seats = table.Column<int>(type: "integer", nullable: false),
                    duties = table.Column<string[]>(type: "text[]", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_role_template_tasks", x => x.id);
                    table.CheckConstraint("ck_role_template_tasks_seats", "seats >= 1");
                    table.ForeignKey(
                        name: "fk_role_template_tasks_role_templates_role_template_id",
                        column: x => x.role_template_id,
                        principalTable: "role_templates",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "briefing_scores",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    posting_id = table.Column<Guid>(type: "uuid", nullable: true),
                    event_name = table.Column<string>(type: "text", nullable: false),
                    task_title = table.Column<string>(type: "text", nullable: false),
                    score = table.Column<int>(type: "integer", nullable: false),
                    out_of = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_briefing_scores", x => x.id);
                    table.CheckConstraint("ck_briefing_scores_score", "score >= 0 AND out_of >= 1");
                    table.ForeignKey(
                        name: "fk_briefing_scores_postings_posting_id",
                        column: x => x.posting_id,
                        principalTable: "postings",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_briefing_scores_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "departures",
                columns: table => new
                {
                    posting_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    no_show = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_departures", x => new { x.posting_id, x.user_id });
                    table.ForeignKey(
                        name: "fk_departures_postings_posting_id",
                        column: x => x.posting_id,
                        principalTable: "postings",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_departures_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ledger_entries",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    event_name = table.Column<string>(type: "text", nullable: false),
                    date = table.Column<DateOnly>(type: "date", nullable: true),
                    kind = table.Column<string>(type: "text", nullable: false),
                    source = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_ledger_entries", x => x.id);
                    table.ForeignKey(
                        name: "fk_ledger_entries_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "practice_runs",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    seconds = table.Column<int>(type: "integer", nullable: false),
                    retries = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_practice_runs", x => x.id);
                    table.CheckConstraint("ck_practice_runs_result", "seconds >= 1 AND retries >= 0");
                    table.ForeignKey(
                        name: "fk_practice_runs_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "shift_records",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    posting_id = table.Column<Guid>(type: "uuid", nullable: true),
                    event_name = table.Column<string>(type: "text", nullable: false),
                    date = table.Column<DateOnly>(type: "date", nullable: true),
                    task_title = table.Column<string>(type: "text", nullable: false),
                    skill = table.Column<string>(type: "text", nullable: false),
                    hours = table.Column<double>(type: "double precision", nullable: false),
                    on_time = table.Column<bool>(type: "boolean", nullable: false),
                    mentored = table.Column<bool>(type: "boolean", nullable: false),
                    feedback = table.Column<bool>(type: "boolean", nullable: false),
                    stamp = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_shift_records", x => x.id);
                    table.ForeignKey(
                        name: "fk_shift_records_postings_posting_id",
                        column: x => x.posting_id,
                        principalTable: "postings",
                        principalColumn: "id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "fk_shift_records_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "volunteer_profiles",
                columns: table => new
                {
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    avatar = table.Column<string>(type: "text", nullable: false),
                    blurb = table.Column<string>(type: "text", nullable: false),
                    member_no = table.Column<string>(type: "text", nullable: false),
                    days_waiting = table.Column<int>(type: "integer", nullable: false),
                    lead_experience = table.Column<bool>(type: "boolean", nullable: false),
                    mlai_member = table.Column<bool>(type: "boolean", nullable: false),
                    skills = table.Column<string[]>(type: "text[]", nullable: false),
                    track_committed = table.Column<int>(type: "integer", nullable: false),
                    track_attended = table.Column<int>(type: "integer", nullable: false),
                    track_on_time = table.Column<int>(type: "integer", nullable: false),
                    track_released = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_volunteer_profiles", x => x.user_id);
                    table.ForeignKey(
                        name: "fk_volunteer_profiles_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "applications",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    posting_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    task_id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_applications", x => x.id);
                    table.ForeignKey(
                        name: "fk_applications_posting_tasks_task_id",
                        column: x => x.task_id,
                        principalTable: "posting_tasks",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_applications_postings_posting_id",
                        column: x => x.posting_id,
                        principalTable: "postings",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_applications_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "shifts",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    posting_id = table.Column<Guid>(type: "uuid", nullable: false),
                    task_id = table.Column<Guid>(type: "uuid", nullable: false),
                    user_id = table.Column<Guid>(type: "uuid", nullable: false),
                    status = table.Column<string>(type: "text", nullable: false),
                    offer_reason = table.Column<string>(type: "text", nullable: false),
                    score = table.Column<int>(type: "integer", nullable: false),
                    late = table.Column<bool>(type: "boolean", nullable: false),
                    late_arrival = table.Column<string>(type: "text", nullable: true),
                    pass_code = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_shifts", x => x.id);
                    table.ForeignKey(
                        name: "fk_shifts_posting_tasks_task_id",
                        column: x => x.task_id,
                        principalTable: "posting_tasks",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_shifts_postings_posting_id",
                        column: x => x.posting_id,
                        principalTable: "postings",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_shifts_users_user_id",
                        column: x => x.user_id,
                        principalTable: "users",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "application_also_tasks",
                columns: table => new
                {
                    application_id = table.Column<Guid>(type: "uuid", nullable: false),
                    task_id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_application_also_tasks", x => new { x.application_id, x.task_id });
                    table.ForeignKey(
                        name: "fk_application_also_tasks_applications_application_id",
                        column: x => x.application_id,
                        principalTable: "applications",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_application_also_tasks_posting_tasks_task_id",
                        column: x => x.task_id,
                        principalTable: "posting_tasks",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "application_slots",
                columns: table => new
                {
                    application_id = table.Column<Guid>(type: "uuid", nullable: false),
                    slot_id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_application_slots", x => new { x.application_id, x.slot_id });
                    table.ForeignKey(
                        name: "fk_application_slots_applications_application_id",
                        column: x => x.application_id,
                        principalTable: "applications",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_application_slots_posting_slots_slot_id",
                        column: x => x.slot_id,
                        principalTable: "posting_slots",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "ix_application_also_tasks_task_id",
                table: "application_also_tasks",
                column: "task_id");

            migrationBuilder.CreateIndex(
                name: "ix_application_slots_slot_id",
                table: "application_slots",
                column: "slot_id");

            migrationBuilder.CreateIndex(
                name: "ix_applications_posting_id_user_id",
                table: "applications",
                columns: new[] { "posting_id", "user_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_applications_task_id",
                table: "applications",
                column: "task_id");

            migrationBuilder.CreateIndex(
                name: "ix_applications_user_id",
                table: "applications",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_briefing_scores_posting_id",
                table: "briefing_scores",
                column: "posting_id");

            migrationBuilder.CreateIndex(
                name: "ix_briefing_scores_user_id",
                table: "briefing_scores",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_departures_user_id",
                table: "departures",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_ledger_entries_user_id",
                table: "ledger_entries",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_posting_slots_posting_id",
                table: "posting_slots",
                column: "posting_id");

            migrationBuilder.CreateIndex(
                name: "ix_posting_tasks_posting_id",
                table: "posting_tasks",
                column: "posting_id");

            migrationBuilder.CreateIndex(
                name: "ix_practice_runs_user_id",
                table: "practice_runs",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_role_template_tasks_role_template_id",
                table: "role_template_tasks",
                column: "role_template_id");

            migrationBuilder.CreateIndex(
                name: "ix_role_templates_name",
                table: "role_templates",
                column: "name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_shift_records_posting_id",
                table: "shift_records",
                column: "posting_id");

            migrationBuilder.CreateIndex(
                name: "ix_shift_records_user_id",
                table: "shift_records",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_shifts_pass_code",
                table: "shifts",
                column: "pass_code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_shifts_posting_id_user_id",
                table: "shifts",
                columns: new[] { "posting_id", "user_id" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_shifts_task_id",
                table: "shifts",
                column: "task_id");

            migrationBuilder.CreateIndex(
                name: "ix_shifts_user_id",
                table: "shifts",
                column: "user_id");

            migrationBuilder.CreateIndex(
                name: "ix_users_email",
                table: "users",
                column: "email",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_volunteer_profiles_member_no",
                table: "volunteer_profiles",
                column: "member_no",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "application_also_tasks");

            migrationBuilder.DropTable(
                name: "application_slots");

            migrationBuilder.DropTable(
                name: "briefing_scores");

            migrationBuilder.DropTable(
                name: "departures");

            migrationBuilder.DropTable(
                name: "event_listings");

            migrationBuilder.DropTable(
                name: "ledger_entries");

            migrationBuilder.DropTable(
                name: "practice_runs");

            migrationBuilder.DropTable(
                name: "role_template_tasks");

            migrationBuilder.DropTable(
                name: "shift_records");

            migrationBuilder.DropTable(
                name: "shifts");

            migrationBuilder.DropTable(
                name: "volunteer_profiles");

            migrationBuilder.DropTable(
                name: "applications");

            migrationBuilder.DropTable(
                name: "posting_slots");

            migrationBuilder.DropTable(
                name: "role_templates");

            migrationBuilder.DropTable(
                name: "posting_tasks");

            migrationBuilder.DropTable(
                name: "users");

            migrationBuilder.DropTable(
                name: "postings");
        }
    }
}
