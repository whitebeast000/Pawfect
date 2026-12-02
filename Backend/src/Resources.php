<?php
declare(strict_types=1);

// Resources.php - one small engine that serves list / create / update / delete
// for every "my data" table: pets, health records, weights, appointments,
// care tasks, reminders and diary entries.
//
// Every request is limited to the logged-in person's own data.
// To add a new table later, only add a block to defs() below.

final class Resources
{
    private const MAX_PHOTO = 400000;   // characters of an image saved inside the row

    // URL name => table, who owns it, and which columns may be saved
    private static function defs(): array
    {
        $pet  = ['type' => 'ref',  'to' => 'pet', 'required' => true];
        $pet0 = ['type' => 'ref',  'to' => 'pet'];                       // optional: empty = all pets

        return [
            'pets' => [
                'table' => 'pets', 'scope' => 'owner', 'order' => 'x.created_at, x.id',
                'fields' => [
                    'name'          => ['type' => 'text', 'required' => true, 'max' => 60],
                    'species'       => ['type' => 'enum', 'required' => true, 'values' => ['Dog', 'Cat', 'Rabbit', 'Bird', 'Other']],
                    'breed'         => ['type' => 'text', 'max' => 60],
                    'gender'        => ['type' => 'text', 'max' => 20],
                    'date_of_birth' => ['type' => 'date'],
                    'weight_kg'     => ['type' => 'num', 'min' => 0, 'max' => 500],
                    'colour'        => ['type' => 'text', 'max' => 40],
                    'microchip_no'  => ['type' => 'text', 'max' => 40],
                    'description'   => ['type' => 'text', 'max' => 500],
                    'photo_url'     => ['type' => 'text', 'max' => self::MAX_PHOTO],
                    'health_status' => ['type' => 'text', 'max' => 30],
                ],
            ],
            'health-records' => [
                'table' => 'health_records', 'scope' => 'pet', 'order' => 'x.record_date desc, x.id desc',
                'fields' => [
                    'pet_id'      => $pet,
                    'type'        => ['type' => 'enum', 'required' => true, 'values' => ['vaccination', 'checkup', 'medication', 'other']],
                    'title'       => ['type' => 'text', 'required' => true, 'max' => 120],
                    'record_date' => ['type' => 'date', 'required' => true],
                    'next_due'    => ['type' => 'date'],
                    'notes'       => ['type' => 'text', 'max' => 1000],
                ],
            ],
            'weights' => [
                'table' => 'weight_records', 'scope' => 'pet', 'order' => 'x.recorded_on, x.id',
                'fields' => [
                    'pet_id'      => $pet,
                    'recorded_on' => ['type' => 'date', 'required' => true],
                    'weight_kg'   => ['type' => 'num', 'required' => true, 'min' => 0, 'max' => 500],
                ],
            ],
            'appointments' => [
                'table' => 'appointments', 'scope' => 'pet', 'order' => 'x.appointment_date, x.appointment_time, x.id',
                'join'  => 'left join vets v on v.id = x.vet_id', 'extra' => ', v.full_name as vet_name',
                'fields' => [
                    'pet_id'           => $pet,
                    'vet_id'           => ['type' => 'vet'],
                    'appointment_date' => ['type' => 'date', 'required' => true],
                    'appointment_time' => ['type' => 'time', 'required' => true],
                    'reason'           => ['type' => 'text', 'max' => 120],
                    'status'           => ['type' => 'enum', 'values' => ['scheduled', 'completed', 'cancelled']],
                ],
            ],
            'care' => [
                'table' => 'care_tasks', 'scope' => 'owner', 'order' => 'x.task_time, x.id',
                'fields' => [
                    'pet_id'         => $pet0,
                    'name'           => ['type' => 'text', 'required' => true, 'max' => 40],
                    'category'       => ['type' => 'enum', 'required' => true, 'values' => ['feeding', 'activity', 'health']],
                    'task_time'      => ['type' => 'time'],
                    'last_done_date' => ['type' => 'date'],
                ],
            ],
            'reminders' => [
                'table' => 'reminders', 'scope' => 'owner', 'order' => 'x.remind_date, x.remind_time nulls last, x.id',
                'fields' => [
                    'pet_id'      => $pet0,
                    'type'        => ['type' => 'enum', 'values' => ['vaccination', 'medicine', 'grooming', 'vet', 'other']],
                    'name'        => ['type' => 'text', 'required' => true, 'max' => 40],
                    'details'     => ['type' => 'text', 'max' => 60],
                    'remind_date' => ['type' => 'date', 'required' => true],
                    'remind_time' => ['type' => 'time'],
                    'is_done'     => ['type' => 'bool'],
                ],
            ],
            'diary' => [
                'table' => 'diary_entries', 'scope' => 'pet', 'order' => 'x.entry_date desc, x.id desc',
                'fields' => [
                    'pet_id'     => $pet,
                    'title'      => ['type' => 'text', 'required' => true, 'max' => 120],
                    'content'    => ['type' => 'text', 'max' => 2000],
                    'mood'       => ['type' => 'enum', 'values' => ['happy', 'excited', 'relaxed', 'playful', 'tired', 'unwell', 'calm']],
                    'entry_date' => ['type' => 'date'],
                    'photo_url'  => ['type' => 'text', 'max' => self::MAX_PHOTO],
                ],
            ],
        ];
    }

    public static function names(): array
    {
        return array_keys(self::defs());
    }

    // ------------------------------------------------------------ entry point
    public static function handle(string $name, string $method, ?int $id): never
    {
        $user = Auth::require();
        $def  = self::defs()[$name];

        if ($method === 'GET' && $id === null) {
            self::listAll($def, $user['id']);
        }
        if ($method === 'POST' && $id === null) {
            self::create($name, $def, $user['id']);
        }
        if ($method === 'PUT' && $id !== null) {
            self::update($name, $def, $user['id'], $id);
        }
        if ($method === 'DELETE' && $id !== null) {
            self::delete($name, $def, $user['id'], $id);
        }
        Response::error('Route not found', 404);
    }

    // ------------------------------------------------------------ queries
    private static function scopeSql(array $def): string
    {
        return $def['scope'] === 'owner'
            ? 'x.owner_id = :uid'
            : 'x.pet_id in (select id from pets where owner_id = :uid)';
    }

    private static function selectSql(array $def): string
    {
        return 'select x.*' . ($def['extra'] ?? '') . ' from ' . $def['table'] . ' x ' . ($def['join'] ?? '');
    }

    private static function bind(PDOStatement $stmt, array $values): void
    {
        foreach ($values as $key => $value) {
            $type = match (true) {
                is_null($value) => PDO::PARAM_NULL,
                is_bool($value) => PDO::PARAM_BOOL,
                is_int($value)  => PDO::PARAM_INT,
                default         => PDO::PARAM_STR,
            };
            $stmt->bindValue(':' . $key, $value, $type);
        }
    }

    private static function run(string $sql, array $values): PDOStatement
    {
        $stmt = Database::pdo()->prepare($sql);
        self::bind($stmt, $values);
        $stmt->execute();
        return $stmt;
    }

    private static function items(array $def, string $uid): array
    {
        $sql  = self::selectSql($def) . ' where ' . self::scopeSql($def) . ' order by ' . $def['order'];
        $rows = self::run($sql, ['uid' => $uid])->fetchAll();
        return array_map(fn($r) => self::shape($def, $r), $rows);
    }

    private static function listAll(array $def, string $uid): never
    {
        Response::json(['items' => self::items($def, $uid)]);
    }

    // GET /bundle?names=pets,care,reminders
    // Everything one page needs in ONE request (one login check, one database connection).
    public static function bundle(array $names, array $user): never
    {
        $defs = self::defs();
        $out  = ['user' => Auth::publicUser($user)];

        foreach ($names as $name) {
            if (!isset($defs[$name])) {
                Response::error("Unknown data: $name", 400);
            }
            $out[$name] = self::items($defs[$name], $user['id']);
        }

        // the vets are needed to show appointments
        if (in_array('appointments', $names, true)) {
            $out['vets'] = Database::pdo()->query('select id, full_name from vets where is_active order by id')->fetchAll();
        }
        Response::json($out);
    }

    private static function fetchOne(array $def, string $uid, int $id): ?array
    {
        $sql = self::selectSql($def) . ' where x.id = :id and ' . self::scopeSql($def);
        $row = self::run($sql, ['id' => $id, 'uid' => $uid])->fetch();
        return $row ? self::shape($def, $row) : null;
    }

    private static function create(string $name, array $def, string $uid): never
    {
        $data = self::validate($def, Request::json(), $uid, false);
        if ($def['scope'] === 'owner') {
            $data['owner_id'] = $uid;
        }

        $cols  = array_keys($data);
        $sql   = 'insert into ' . $def['table'] . ' (' . implode(', ', $cols) . ') values (:' . implode(', :', $cols) . ') returning id';
        $newId = (int) self::run($sql, $data)->fetchColumn();

        self::afterChange($name, $data['pet_id'] ?? null);
        Response::json(['item' => self::fetchOne($def, $uid, $newId)], 201);
    }

    private static function update(string $name, array $def, string $uid, int $id): never
    {
        $old = self::fetchOne($def, $uid, $id);
        if (!$old) {
            Response::error('Not found', 404);
        }

        $data = self::validate($def, Request::json(), $uid, true);
        if ($data) {
            $set = implode(', ', array_map(fn($c) => "$c = :$c", array_keys($data)));
            self::run(
                'update ' . $def['table'] . ' x set ' . $set . ' where x.id = :id and ' . self::scopeSql($def),
                $data + ['id' => $id, 'uid' => $uid]
            );
        }

        self::afterChange($name, $data['pet_id'] ?? ($old['pet_id'] ?? null));
        Response::json(['item' => self::fetchOne($def, $uid, $id)]);
    }

    private static function delete(string $name, array $def, string $uid, int $id): never
    {
        $old = self::fetchOne($def, $uid, $id);
        if (!$old) {
            Response::error('Not found', 404);
        }
        self::run('delete from ' . $def['table'] . ' x where x.id = :id and ' . self::scopeSql($def), ['id' => $id, 'uid' => $uid]);

        self::afterChange($name, $old['pet_id'] ?? null);
        Response::json(['deleted' => true]);
    }

    // keeps pets.weight_kg equal to the newest weight record
    private static function afterChange(string $name, mixed $petId): void
    {
        if ($name !== 'weights' || !$petId) {
            return;
        }
        self::run(
            'update pets set weight_kg = (select weight_kg from weight_records where pet_id = :p order by recorded_on desc, id desc limit 1)
             where id = :p and exists (select 1 from weight_records where pet_id = :p)',
            ['p' => (int) $petId]
        );
    }

    // ------------------------------------------------------------ output
    private static function shape(array $def, array $row): array
    {
        unset($row['owner_id']);
        foreach ($def['fields'] as $col => $rule) {
            if (!array_key_exists($col, $row) || $row[$col] === null) {
                continue;
            }
            $row[$col] = match ($rule['type']) {
                'num'       => (float) $row[$col],
                'bool'      => (bool) $row[$col],
                'ref', 'vet' => (int) $row[$col],
                'time'      => substr((string) $row[$col], 0, 5),
                default     => $row[$col],
            };
        }
        $row['id'] = (int) $row['id'];
        return $row;
    }

    // ------------------------------------------------------------ input checks
    private static function validate(array $def, array $input, string $uid, bool $partial): array
    {
        $out = [];

        foreach ($def['fields'] as $col => $rule) {
            $present = array_key_exists($col, $input);
            if (!$present) {
                if (!$partial && !empty($rule['required'])) {
                    Response::error(self::label($col) . ' is required.');
                }
                continue;
            }

            $value = $input[$col];
            if (is_string($value)) {
                $value = trim($value);
            }
            $empty = $value === null || $value === '';

            if ($empty) {
                if (!empty($rule['required'])) {
                    Response::error(self::label($col) . ' is required.');
                }
                $out[$col] = ($rule['type'] === 'bool') ? false : null;
                continue;
            }

            $out[$col] = match ($rule['type']) {
                'text' => self::checkText($col, $value, $rule),
                'enum' => self::checkEnum($col, $value, $rule),
                'date' => self::checkDate($col, $value),
                'time' => self::checkTime($col, $value),
                'num'  => self::checkNumber($col, $value, $rule),
                'bool' => filter_var($value, FILTER_VALIDATE_BOOLEAN),
                'ref'  => self::checkRef($col, $value, $uid),
                'vet'  => self::checkVet($col, $value),
            };
        }
        return $out;
    }

    private static function label(string $col): string
    {
        return ucfirst(str_replace(['_id', '_'], ['', ' '], $col));
    }

    private static function checkText(string $col, mixed $v, array $rule): string
    {
        $v = (string) $v;
        if (textLength($v) > ($rule['max'] ?? 255)) {
            Response::error(self::label($col) . ' is too long.');
        }
        return $v;
    }

    private static function checkEnum(string $col, mixed $v, array $rule): string
    {
        if (!in_array($v, $rule['values'], true)) {
            Response::error(self::label($col) . ' is not valid.');
        }
        return $v;
    }

    private static function checkDate(string $col, mixed $v): string
    {
        if (!is_string($v) || !preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $v, $m) || !checkdate((int) $m[2], (int) $m[3], (int) $m[1])) {
            Response::error(self::label($col) . ' must be a valid date.');
        }
        return $v;
    }

    private static function checkTime(string $col, mixed $v): string
    {
        if (!is_string($v) || !preg_match('/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/', $v)) {
            Response::error(self::label($col) . ' must be a valid time.');
        }
        return $v;
    }

    private static function checkNumber(string $col, mixed $v, array $rule): float
    {
        if (!is_numeric($v) || $v < ($rule['min'] ?? -INF) || $v > ($rule['max'] ?? INF)) {
            Response::error(self::label($col) . ' is not a valid number.');
        }
        return (float) $v;
    }

    // the pet must belong to this person
    private static function checkRef(string $col, mixed $v, string $uid): int
    {
        $ok = self::run('select 1 from pets where id = :id and owner_id = :uid', ['id' => (int) $v, 'uid' => $uid])->fetch();
        if (!is_numeric($v) || !$ok) {
            Response::error('That pet could not be found.', 400);
        }
        return (int) $v;
    }

    private static function checkVet(string $col, mixed $v): int
    {
        $ok = self::run('select 1 from vets where id = :id and is_active', ['id' => (int) $v])->fetch();
        if (!is_numeric($v) || !$ok) {
            Response::error('That veterinarian could not be found.', 400);
        }
        return (int) $v;
    }
}
