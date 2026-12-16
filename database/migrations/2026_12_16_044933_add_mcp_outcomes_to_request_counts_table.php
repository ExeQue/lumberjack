<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * How many MCP calls of a count failed, which their HTTP status does not say, and of how
 * many the SDK could not tell.
 */
return new class () extends Migration {
    public function up(): void
    {
        Schema::table('request_counts', function (Blueprint $table) {
            $table->unsignedBigInteger('failed_count')->default(0);
            $table->unsignedBigInteger('unknown_count')->default(0);
        });
    }

    public function down(): void
    {
        Schema::table('request_counts', function (Blueprint $table) {
            $table->dropColumn(['failed_count', 'unknown_count']);
        });
    }
};
