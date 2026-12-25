PRAGMA defer_foreign_keys=TRUE;
CREATE TABLE users (
    id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    avatar_url TEXT,
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN (
            'pending_verification',
            'active',
            'suspended',
            'locked',
            'deleted'
        )),
    email_verified INTEGER NOT NULL DEFAULT 0
        CHECK (email_verified IN (0, 1)),
    phone_verified INTEGER NOT NULL DEFAULT 0
        CHECK (phone_verified IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at TEXT
, admin_grants_epoch INTEGER NOT NULL DEFAULT 0
    CHECK (admin_grants_epoch >= 0));
INSERT INTO "users" ("id","display_name","avatar_url","status","email_verified","phone_verified","created_at","updated_at","last_login_at","admin_grants_epoch") VALUES('eef6a084-4cd5-4670-b2b9-9ac79728d509','Trần Văn Dĩnh',NULL,'active',1,0,'2026-12-03 12:37:58','2026-12-12 10:18:22','2026-12-12 10:18:22',0);
INSERT INTO "users" ("id","display_name","avatar_url","status","email_verified","phone_verified","created_at","updated_at","last_login_at","admin_grants_epoch") VALUES('4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','trần VĂn Dĩnh',NULL,'active',1,0,'2026-12-03 14:27:10','2026-12-13 11:01:54','2026-12-13 11:01:54',0);
INSERT INTO "users" ("id","display_name","avatar_url","status","email_verified","phone_verified","created_at","updated_at","last_login_at","admin_grants_epoch") VALUES('f8b3db37-4690-425a-8cea-5d43c3bfeaa9','Tạ Thị Thùy',NULL,'active',1,0,'2026-12-13 08:04:43','2026-12-13 11:28:28','2026-12-13 11:28:28',0);
CREATE TABLE user_auth_methods (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    provider TEXT NOT NULL
        CHECK (provider IN (
            'pi',
            'google',
            'email',
            'phone'
        )),
    provider_user_id TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    password_hash TEXT,
    is_primary INTEGER NOT NULL DEFAULT 0
        CHECK (is_primary IN (0, 1)),
    verified_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    UNIQUE(provider, provider_user_id)
);
INSERT INTO "user_auth_methods" ("id","user_id","provider","provider_user_id","email","phone","password_hash","is_primary","verified_at","created_at","updated_at") VALUES('21d2a470-da85-4777-9c90-3beeac7a3ae5','eef6a084-4cd5-4670-b2b9-9ac79728d509','email','dinhtienty1984@gmail.com','dinhtienty1984@gmail.com',NULL,'pbkdf2$sha256$100000$7345f1e0a41984066738479dee4a77ec$cee345b37839c67eaff89c3a96defe112ec9eec601dc6d7ecd462ffa0a4dcb9d',1,'2026-12-08 04:31:38','2026-12-03 12:37:58','2026-12-08 04:31:38');
INSERT INTO "user_auth_methods" ("id","user_id","provider","provider_user_id","email","phone","password_hash","is_primary","verified_at","created_at","updated_at") VALUES('10015852-f76a-4305-a8e8-d941b4c7682c','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','email','tranvandinh1281984@gmail.com','tranvandinh1281984@gmail.com',NULL,'pbkdf2$sha256$100000$c8173f657162deec2251243958a6d899$463eb04171e2f720b13d167167a41a2fd0ae8ab6a7f67de4844f207628c79dab',1,'2026-12-04 01:19:22','2026-12-03 14:27:10','2026-12-04 01:19:22');
INSERT INTO "user_auth_methods" ("id","user_id","provider","provider_user_id","email","phone","password_hash","is_primary","verified_at","created_at","updated_at") VALUES('8775bf65-7d28-46c7-b174-b860dbf6e99a','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','email','tranvandinh19842012@gmail.com','tranvandinh19842012@gmail.com',NULL,'pbkdf2$sha256$100000$e9d3020d171cabcf580be85e727ef591$4188da28558b1978f8247737d259928833871bd2ec4a6ee2f45bceb157e7e36c',1,'2026-12-13 08:05:19','2026-12-13 08:04:43','2026-12-13 08:05:19');
CREATE TABLE roles (
    id TEXT PRIMARY KEY,
    role_code TEXT NOT NULL UNIQUE,
    role_name TEXT NOT NULL,
    description TEXT,
    is_system_role INTEGER NOT NULL DEFAULT 1
        CHECK (is_system_role IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "roles" ("id","role_code","role_name","description","is_system_role","created_at") VALUES('role_customer','customer','Khách hàng','Được mua hàng và quản lý đơn hàng cá nhân',1,'2026-11-28 19:33:17');
INSERT INTO "roles" ("id","role_code","role_name","description","is_system_role","created_at") VALUES('role_seller_pending','seller_pending','Người bán chờ duyệt','Đã gửi yêu cầu trở thành người bán',1,'2026-11-28 19:33:17');
INSERT INTO "roles" ("id","role_code","role_name","description","is_system_role","created_at") VALUES('role_seller','seller','Người bán','Quản lý gian hàng, sản phẩm và đơn hàng của mình',1,'2026-11-28 19:33:17');
INSERT INTO "roles" ("id","role_code","role_name","description","is_system_role","created_at") VALUES('role_admin','admin','Quản trị viên','Quản lý các chức năng được Super Admin phân quyền',1,'2026-11-28 19:33:17');
INSERT INTO "roles" ("id","role_code","role_name","description","is_system_role","created_at") VALUES('role_super_admin','super_admin','Super Admin','Quản trị toàn bộ hệ thống Pi Market Cộng Đồng',1,'2026-11-28 19:33:17');
CREATE TABLE user_roles (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    role_id TEXT NOT NULL,
    granted_by TEXT,
    granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TEXT,
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'revoked', 'expired')),

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    FOREIGN KEY (role_id)
        REFERENCES roles(id),

    FOREIGN KEY (granted_by)
        REFERENCES users(id),

    UNIQUE(user_id, role_id)
);
INSERT INTO "user_roles" ("id","user_id","role_id","granted_by","granted_at","expires_at","status") VALUES('814c25a0-deb6-4238-85db-713b7754f0f6','eef6a084-4cd5-4670-b2b9-9ac79728d509','role_customer',NULL,'2026-12-03 12:37:58',NULL,'active');
INSERT INTO "user_roles" ("id","user_id","role_id","granted_by","granted_at","expires_at","status") VALUES('f4eb88ce-d700-4f81-8236-e310490c4a2f','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','role_customer',NULL,'2026-12-03 14:27:10',NULL,'active');
INSERT INTO "user_roles" ("id","user_id","role_id","granted_by","granted_at","expires_at","status") VALUES('548c2d1c3b6105cc64ddc92d27078a41','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','role_super_admin',NULL,'2026-12-08 03:43:16',NULL,'active');
INSERT INTO "user_roles" ("id","user_id","role_id","granted_by","granted_at","expires_at","status") VALUES('92f80605-714c-49a6-aa5f-c93d53e175d9','eef6a084-4cd5-4670-b2b9-9ac79728d509','role_seller','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2026-12-11 22:30:12',NULL,'active');
INSERT INTO "user_roles" ("id","user_id","role_id","granted_by","granted_at","expires_at","status") VALUES('ff2fd06e-90fa-4fbf-b3e4-70e5c4eff3ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','role_seller','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2026-12-08 08:46:51',NULL,'active');
INSERT INTO "user_roles" ("id","user_id","role_id","granted_by","granted_at","expires_at","status") VALUES('8b91b590-5738-40db-8fcc-0a9c91b555e8','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','role_customer',NULL,'2026-12-13 08:04:43',NULL,'active');
INSERT INTO "user_roles" ("id","user_id","role_id","granted_by","granted_at","expires_at","status") VALUES('300b0faf-5520-4980-8568-4fca431b99d3','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','role_seller','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2026-12-13 08:09:02',NULL,'active');
CREATE TABLE password_reset_requests (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    auth_method_id TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    request_ip TEXT,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    FOREIGN KEY (auth_method_id)
        REFERENCES user_auth_methods(id)
        ON DELETE CASCADE
);
CREATE TABLE verification_codes (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    destination TEXT NOT NULL,
    verification_type TEXT NOT NULL
        CHECK (verification_type IN (
            'email',
            'phone',
            'password_reset',
            'account_verification'
        )),
    code_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    verified_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);
INSERT INTO "verification_codes" ("id","user_id","destination","verification_type","code_hash","expires_at","attempts","verified_at","created_at") VALUES('b7d45bc8-d6e1-4cb1-b997-01629a4e311e','eef6a084-4cd5-4670-b2b9-9ac79728d509','dinhtienty1984@gmail.com','account_verification','da4d224248409ff222e490ba5c482bae410fb03d5ec04f56281af6e79ac49dbf','2026-12-03T12:47:58.169Z',0,'2026-12-08 04:31:19','2026-12-03 12:37:58');
INSERT INTO "verification_codes" ("id","user_id","destination","verification_type","code_hash","expires_at","attempts","verified_at","created_at") VALUES('bd1289a8-f03a-47b9-b312-c34047b2e58e','eef6a084-4cd5-4670-b2b9-9ac79728d509','dinhtienty1984@gmail.com','account_verification','3228336937edaeb0c9e5316446499cc4f1a39af192ba65280a372c65065ba0aa','2026-12-03T12:50:05.424Z',0,'2026-12-03 12:40:06','2026-12-03 12:40:05');
INSERT INTO "verification_codes" ("id","user_id","destination","verification_type","code_hash","expires_at","attempts","verified_at","created_at") VALUES('f6f8e89d-1627-4d30-b931-097445e6eca9','eef6a084-4cd5-4670-b2b9-9ac79728d509','dinhtienty1984@gmail.com','account_verification','065e575b7a2536ad4bb74bac2194ac7434c1bc4fb66ce68e0ba46cc08e2d0c41','2026-12-03T12:52:01.725Z',0,'2026-12-03 12:42:02','2026-12-03 12:42:01');
INSERT INTO "verification_codes" ("id","user_id","destination","verification_type","code_hash","expires_at","attempts","verified_at","created_at") VALUES('2b0c53b7-5931-4040-8d9d-df3af3a706b8','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','tranvandinh1281984@gmail.com','account_verification','bd4eb79800bada23d2a2b0eb55eb85b668fc92f6bb2290a5cfef8f6e30999ef1','2026-12-03T14:37:09.981Z',0,'2026-12-04 00:36:34','2026-12-03 14:27:10');
INSERT INTO "verification_codes" ("id","user_id","destination","verification_type","code_hash","expires_at","attempts","verified_at","created_at") VALUES('b22f5142-bd5f-49fe-9640-24dd4a3ba718','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','tranvandinh1281984@gmail.com','account_verification','8fb497f886b5e62c6352db8e686b1aedf96dabce4f4b2d3332a5dba267b983f5','2026-12-04T00:46:33.841Z',0,'2026-12-04 01:19:04','2026-12-04 00:36:33');
INSERT INTO "verification_codes" ("id","user_id","destination","verification_type","code_hash","expires_at","attempts","verified_at","created_at") VALUES('28d58348-e15b-4e58-8344-f44fdd2d5c79','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','tranvandinh1281984@gmail.com','account_verification','fd817fd3996525b1fe16ed85a7a73daa305fa8431efb29abaaef652daa37d154','2026-12-04T01:29:03.975Z',1,'2026-12-04 01:19:22','2026-12-04 01:19:04');
INSERT INTO "verification_codes" ("id","user_id","destination","verification_type","code_hash","expires_at","attempts","verified_at","created_at") VALUES('0dd5db67-6041-47ae-8408-9e1cedb459f3','eef6a084-4cd5-4670-b2b9-9ac79728d509','dinhtienty1984@gmail.com','account_verification','b2bcc8814fd5fd39c4e21e1a9fea0916fadbd6f0d81bcb47a1cbdc8eb82db7a4','2026-12-08T04:41:19.329Z',1,'2026-12-08 04:31:38','2026-12-08 04:31:19');
INSERT INTO "verification_codes" ("id","user_id","destination","verification_type","code_hash","expires_at","attempts","verified_at","created_at") VALUES('2a07ec74-f95a-4596-8504-aa1ec0b4741a','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','tranvandinh19842012@gmail.com','account_verification','0921ff1d9471b1239062a7d12586c065b622f8eaf7178fb87265174339f4f3ef','2026-12-13T08:14:43.127Z',1,'2026-12-13 08:05:19','2026-12-13 08:04:43');
CREATE TABLE user_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    session_token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    revoked_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_seen_at TEXT,
    ip_address TEXT,
    user_agent TEXT,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('5f3a5e49-3e2e-469d-b416-cc5b6268eaf3','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','06083bc6437f031977715ed698d6a52db9857fde55bff8b18491f0c0a0d2553d','2026-12-11T01:19:25.105Z',NULL,'2026-12-04 01:19:25','2026-12-04 01:19:25','113.184.3.64','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('32f33d6d-5eb2-4992-bfeb-99dca5279fae','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','ed852818cda648153803094ff2ef579af2b31a7296000a307e1992c92a6e7c7f','2026-12-11T01:19:46.799Z',NULL,'2026-12-04 01:19:46','2026-12-04 01:19:46','113.184.3.64','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('a87bd358-03a6-46d5-9178-cdb08fff7335','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','b3ccf91b0949f2e3c2bdf69a969005e3299708dd03a35a73b329bb026401d54a','2026-12-11T01:21:34.749Z',NULL,'2026-12-04 01:21:34','2026-12-04 01:21:34','113.184.3.64','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('4f70bed0-d87b-492f-a312-8429012fe45f','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','f14ddd0422b2dcf04af8f407a04a0a1ebc3379f8a46f69a1593626ad5b2307d5','2026-12-11T01:25:48.951Z',NULL,'2026-12-04 01:25:48','2026-12-04 01:25:48','113.184.3.64','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('c492290a-4e7c-4e55-a127-06382ecb32f0','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','d71ab44928b0574048eb11ff5f12cb63c3f7b469e7ae39b7bb89a776d047e26e','2026-12-11T03:53:38.982Z',NULL,'2026-12-04 03:53:39','2026-12-04 03:53:39','113.184.3.64','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('5abec2a0-6558-45c5-88ab-fc5d4c7e88ca','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','9f3ca14d9d0c55120627f84ead83fb6bdf935e9d19902891528584047cd9f303','2026-12-11T04:11:58.590Z',NULL,'2026-12-04 04:11:58','2026-12-04 04:11:58','2401:d800:f44:9a0b:2416:68b5:63fe:cc2a','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158 Version/11.1.1 Safari/605.1.15');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('0453e0bc-7cf3-404c-8753-21849b7f4add','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','85516ce01413563f09254fc2efe14f778787148da1b394e740508e67b223b546','2026-12-13T13:04:22.819Z',NULL,'2026-12-06 13:04:23','2026-12-06 13:04:23','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('a7c2a25b-8826-4f94-b59c-7fdaa8c2f41c','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','e61acaa42964a24bd39bb40470cc7c67cfc8fccf5f15edfcf8d76b138b4ecb68','2026-12-13T13:39:58.323Z',NULL,'2026-12-06 13:39:58','2026-12-06 13:39:58','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('b806bf87-02aa-4757-a61a-64f319e04156','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','f34d4bede2d1e2889569adfca98ab0374e3aa39a6d9315c929c7cbff3bc1b62d','2026-12-13T14:02:25.115Z',NULL,'2026-12-06 14:02:25','2026-12-06 14:02:25','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('67c2ab9a-3d2c-4a51-bfee-6bb6569a634e','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','6c763868eed481cceb26f2deb9bbd343ca11f622830b9cee82d1a2b57e2d22cc','2026-12-13T14:02:47.239Z',NULL,'2026-12-06 14:02:47','2026-12-06 14:02:47','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('c74a3c11-7381-46be-82a5-f7046f54d85d','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','7af43e64803eceaf17dd6bb64bdf9e8bab0e8ded33800c8e9a1b8326dcd2f642','2026-12-13T14:05:19.044Z',NULL,'2026-12-06 14:05:19','2026-12-06 14:05:19','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('893c79af-22c7-45e1-a179-34eb6d7c33cb','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','258662ce3f116007e4eab8a87217382b27ee67d552f3d3cef9c62320ebe06d28','2026-12-13T14:05:34.787Z',NULL,'2026-12-06 14:05:34','2026-12-06 14:05:34','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('8e2a1e3f-53d5-4545-be38-484e08b7df05','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','3dce3fbda36dc2260185e3df5039a99e9df84a459e0e47049ad1d8be7ff7f64b','2026-12-13T14:05:52.819Z',NULL,'2026-12-06 14:05:52','2026-12-06 14:05:52','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('a81a2462-1dc0-4c93-b74d-34371208a623','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','c460b670b80006ab151775850f3830fd4dd59527806d2dfab98f7a3bbd63ddac','2026-12-13T14:17:21.899Z','2026-12-06 14:17:53','2026-12-06 14:17:21','2026-12-06 14:17:23','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('612540e0-6d3e-40d3-889d-12baacd6939b','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','20d710cf5b9107db59eca4751e5261c6e3fd17a8726f3f7216f973eb4501ecbd','2026-12-13T14:18:15.848Z','2026-12-06 14:20:29','2026-12-06 14:18:15','2026-12-06 14:18:16','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('88e01966-f053-4b97-9c9d-699de5493fd9','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','f26d816ab71b27feb1d0f9fdd8b6b41a8a67c2e922d3ac2038dee5d5de87934f','2026-12-14T08:17:56.803Z',NULL,'2026-12-07 08:17:56','2026-12-07 08:22:06','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('9a4d5d0a-1a70-48b6-aa67-c712d13bfc4e','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','e3389e8566c142bb2e06928d6fa85e19feb45964a65168f148fd7ae482d4f2bd','2026-12-15T04:17:55.507Z',NULL,'2026-12-08 04:17:55','2026-12-08 04:17:57','2401:d800:b6:57c:f887:8de3:c6f8:5c5b','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158 Version/11.1.1 Safari/605.1.15');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('2b83d7bb-da5c-4a8b-a806-7ef7ae1e4d05','eef6a084-4cd5-4670-b2b9-9ac79728d509','19f5a61f55584ef42032d0576fe02d36399d9dbe0b77d3fcf76a3641e622d959','2026-12-15T04:31:57.662Z',NULL,'2026-12-08 04:31:57','2026-12-08 04:31:58','2401:d800:b6:57c:f887:8de3:c6f8:5c5b','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158 Version/11.1.1 Safari/605.1.15');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('4ac6bf52-88bf-4d56-b7a3-518f4eba98d9','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','7a8ab7cf009ebab835965be222b55e091cf2168a9f56860a73d30dddb6c265b5','2026-12-15T04:33:17.565Z',NULL,'2026-12-08 04:33:17','2026-12-08 04:47:42','2401:d800:b6:57c:f887:8de3:c6f8:5c5b','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158 Version/11.1.1 Safari/605.1.15');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('09727a1b-4c23-477f-a12d-0c38f5f1b40b','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','9ee3c1650d49a2fc14933a88edc7cc12ead693d686d6f91434a9b95948c4efcd','2026-12-15T04:41:55.855Z',NULL,'2026-12-08 04:41:55','2026-12-08 04:44:04','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('3229baad-8185-47d8-aa83-9da2ee118585','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','588c4788350b2a3baa73b7ec70aec3683e8fdc011707c082dfe2d2d67fe4b6cd','2026-12-15T07:04:18.435Z',NULL,'2026-12-08 07:04:18','2026-12-08 07:05:12','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('647ccbd6-c32b-46d6-8b14-cf57bdfc82ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','f89fb11ab09505be19149ef2b270076d8919e8deccb307e104996eef1985f784','2026-12-15T07:05:32.651Z',NULL,'2026-12-08 07:05:32','2026-12-08 07:06:06','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('7673e1a3-74a6-48b5-804c-965057aec736','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','1779aec789c7389f31ea77787d7259df025bc4cc53a6594c725af37aa4c43c76','2026-12-15T07:06:36.195Z',NULL,'2026-12-08 07:06:36','2026-12-08 07:06:36','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('272054d2-7b53-4cb2-86d5-6c83f651d8e7','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','c2277760ee86b8cb918e6857bdd669697fb675fcea994e8c5bcbece4a1bc6538','2026-12-15T07:08:24.531Z','2026-12-08 07:11:01','2026-12-08 07:08:24','2026-12-08 07:10:45','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('6ab44e56-8195-40e8-a691-7fb5b1d9eeed','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','c2e9dedc44600dd6a26a4a4eb6da6a9902e7ccb4968edcec6a883c6f0818b797','2026-12-15T07:11:05.698Z',NULL,'2026-12-08 07:11:05','2026-12-08 07:11:44','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('1f57cb32-5f35-4647-b76a-6f5a92c609e8','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','40a00496c5a835db31b9c3ceab7e640d29449b52987e8b45c20b5b7cdb372168','2026-12-15T07:39:18.963Z',NULL,'2026-12-08 07:39:19','2026-12-08 07:54:48','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('e0f7c03b-ddf6-42d2-9e5a-4321e386e2b7','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','120f8b6539f5ad4b61e70c4dbbb6920484e7fbd55e139a1f350cc91b9acef2a7','2026-12-15T07:56:14.202Z',NULL,'2026-12-08 07:56:14','2026-12-08 07:56:14','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('0c674c76-6959-436e-923d-97568aa027d0','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','be663bc0cb7ca0e124fcde7b177a9f24b9fb5c11d64e9650aaab7285e063b5b6','2026-12-15T08:46:00.982Z',NULL,'2026-12-08 08:46:01','2026-12-08 08:50:39','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('416557f5-7120-4c25-b632-6fa59a18208a','eef6a084-4cd5-4670-b2b9-9ac79728d509','a0c36546eefb161ffdf11f6839aecc4ce4509d0c7da680ddc7774c3d7ebfe27e','2026-12-15T08:51:08.138Z',NULL,'2026-12-08 08:51:08','2026-12-08 08:52:11','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('14683010-19e8-4d9d-920b-9b31752d078c','eef6a084-4cd5-4670-b2b9-9ac79728d509','ed40b013db1bf0f656bacf7eda9e48f50dcad651694eb62cd1b66afbb3daa8a0','2026-12-15T08:52:56.737Z',NULL,'2026-12-08 08:52:56','2026-12-08 09:10:43','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('fd1abc2d-f48f-4f9b-a301-75ba592e5ece','eef6a084-4cd5-4670-b2b9-9ac79728d509','177a2d0eed2cb778d0afdd7c2b86288ba63de96421fecf1f7f4ce81514149b66','2026-12-15T12:38:28.173Z','2026-12-08 12:39:48','2026-12-08 12:38:28','2026-12-08 12:39:41','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('ce5e1991-026e-409e-a142-080ff059366b','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','756ae0d3ef32e2ead7b1b2ecc990e1fd66f284990eedafa885d5050e6682747a','2026-12-15T12:39:56.911Z',NULL,'2026-12-08 12:39:56','2026-12-08 12:44:26','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('1f8c26dd-df6d-4dff-873c-3b7abb2cff28','eef6a084-4cd5-4670-b2b9-9ac79728d509','6770cf1d85eee8ca4af15accdf4a284c6555ebf0aea2e2545b7eef861c3a14fb','2026-12-15T15:57:16.548Z',NULL,'2026-12-08 15:57:16','2026-12-08 22:42:04','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('6c6eb104-1f4c-48d2-96a7-bfaf850211fb','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','fe998617e19de457c610f1012c3cc3dd8de279f1bb2aa4258972be8d20b7d2f2','2026-12-15T23:24:04.933Z',NULL,'2026-12-08 23:24:04','2026-12-08 23:24:05','113.191.167.29','Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('f58faf14-8624-49c3-8def-0e6c4dfcdb14','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','612eb351c6666e2f693a74a9b488bc581cc8636d0eb95cb01ffc70b715cbddf2','2026-12-16T01:51:47.761Z',NULL,'2026-12-09 01:51:47','2026-12-09 01:55:54','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('59ac6774-1e17-4d1d-a305-3b2310639136','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','08e7f6ee06e406d77e9ba1c433ec216f7bbc3bf71415f3b118220772c9711b97','2026-12-16T01:57:13.668Z',NULL,'2026-12-09 01:57:13','2026-12-09 01:57:48','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('be6b03be-7a2b-428c-9d8f-902010c412e9','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','44ffb3144693b9e134890cb68f897023f7688785328dc5f9896d5def2106d86c','2026-12-16T02:22:28.286Z',NULL,'2026-12-09 02:22:28','2026-12-09 02:36:22','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('12cb7ee4-b809-4dc4-b5ed-d3033061fd57','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','26a4591fa76c5f1ed3692905e459d4b7c8ba97bc9174f5f4484e8e19035cb37b','2026-12-16T02:36:29.175Z',NULL,'2026-12-09 02:36:29','2026-12-09 02:37:23','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('94f6c1ab-5b05-4ee3-b2e7-e4905df3ff39','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','99b25f94f0073ac5a73c757389c098a09bcbbcfe25a759252ee9168de424851e','2026-12-16T02:37:56.591Z',NULL,'2026-12-09 02:37:56','2026-12-09 02:37:57','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('a068fd80-fbeb-43a7-9982-2990f1a0b1f9','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','1301b69b12afc8e27430e74ffca79063ad1db395761d6a659d63f1404fc91139','2026-12-16T13:43:37.913Z',NULL,'2026-12-09 13:43:38','2026-12-09 13:44:35','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('625f7763-fb66-49e3-8c1a-22845ef7e1e4','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','62a8b9a81073bf323ebd0076f634605c8177b669f764d424ec080131caa634df','2026-12-17T00:30:10.048Z',NULL,'2026-12-10 00:30:10','2026-12-10 00:32:45','2401:d800:b4:5210:4d7b:5dd5:b0e6:c048','Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('cb28ca7c-abb0-42e1-b9c9-c1e43473fc78','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','88a229fe9ae21107a37dac55ba4a61112e10f5aba7c3a3e8404637e75b66eec8','2026-12-17T00:33:41.653Z',NULL,'2026-12-10 00:33:41','2026-12-10 01:31:02','2401:d800:b4:5210:4d7b:5dd5:b0e6:c048','Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('2407439f-7e17-4f10-948d-c88d0749f13b','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','59a58c384545d659db39084c7f2641558f91bdb1e63d0fe6a65e6e92b44293a5','2026-12-17T01:31:33.106Z',NULL,'2026-12-10 01:31:33','2026-12-10 04:41:25','2401:d800:b4:5210:4d7b:5dd5:b0e6:c048','Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('92cc07ac-148b-4381-9a79-83c19efb4e4d','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2fa3b9b912aa18eb1b59607228b5625cd1cc957c44e561f37f5e47df665ea792','2026-12-17T04:32:14.275Z',NULL,'2026-12-10 04:32:14','2026-12-10 05:59:52','2401:d800:b4:5210:71d3:c301:89a0:4f1c','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('5da807a9-c930-40e4-85e5-77832f429701','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','651fc44fd601f620c91d7a5d97d9b20739198defa6aeb47e271b58c0686a3e6c','2026-12-17T05:51:23.658Z',NULL,'2026-12-10 05:51:23','2026-12-13 08:36:22','2401:d800:b4:5210:4d7b:5dd5:b0e6:c048','Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('3fbe06ff-5b1d-42ac-a1fb-a351399e8512','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','5924a9efe49d9d0df8d7e96754974afeed2c17aa87159a321f6c3e04264ba3f6','2026-12-17T06:48:37.360Z',NULL,'2026-12-10 06:48:37','2026-12-10 07:10:56','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('f942d792-b241-48f0-9292-0e89d9e5f258','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','1a4e780cb9f60e36962a19879718967e69828727031d41d176dffb81afeb0bc7','2026-12-17T07:11:05.384Z',NULL,'2026-12-10 07:11:05','2026-12-10 11:55:38','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('d2067a88-bdca-4c4a-ae19-1a5d0ee9a714','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','33c542ea2720f01b8fcbdb7a2835e59424b4e3348d99f7a13ba4ea0e69ca205b','2026-12-17T15:42:56.343Z',NULL,'2026-12-10 15:42:56','2026-12-10 16:10:46','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('d4b79d97-4bcf-4a70-9c6c-d90b1c1e5a53','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','57e6f72723b3fc4b1e6c801994f23d464e83837ebf1b79a2c6d9760dc25df8b0','2026-12-18T03:09:31.651Z',NULL,'2026-12-11 03:09:31','2026-12-11 03:12:03','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('79043f31-237d-4fd0-8588-711688f4fc17','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','cdedfc56f584fd1dab075c12b423bd3615bbfbc32556338c164fd4d3c909394a','2026-12-18T03:12:10.146Z','2026-12-11 03:12:13','2026-12-11 03:12:10','2026-12-11 03:12:10','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('f8a249db-49a3-47db-8026-a0babf8a3d62','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','340661e6faa834d9a733b58bceca303414ad66701081507997bb2eadbde2c559','2026-12-18T03:12:24.730Z','2026-12-11 03:13:21','2026-12-11 03:12:24','2026-12-11 03:13:16','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('1a0baddb-9ff6-4994-bc34-5284a2edd81a','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4531454cc9a2ade5d0f87357a67dd8c6b8141e385bcf2ca478f1011c21e9a97e','2026-12-18T03:13:26.453Z','2026-12-11 03:14:39','2026-12-11 03:13:26','2026-12-11 03:14:33','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('231a7554-4aa4-4374-8135-88e5a59951d3','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2d8a39a3073d6c9a990abfe9e18e831ff70d2a5a9ecd55051d2219a186e6a037','2026-12-18T03:14:49.410Z',NULL,'2026-12-11 03:14:49','2026-12-11 03:59:48','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('ec34cb52-f5b1-4285-b1d0-87c8e76697e6','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','15c5138334051cc15f08a8cf909d1f811e3cd23a4de4cd94173be9648a575511','2026-12-18T10:58:05.636Z',NULL,'2026-12-11 10:58:05','2026-12-11 10:59:55','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('b95d3734-70e2-42b0-935d-686af991a36e','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','07e65a0610e05ac17f509379203aa0444d8686981320ac8b54e9c91430c1c155','2026-12-18T13:05:56.965Z',NULL,'2026-12-11 13:05:57','2026-12-11 13:05:59','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('7c5bcc19-1f44-4a09-a686-7fc92f5a53e5','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','20b98505f00eb50b8e6d5687cb152d8d94c66c00420545a17901bb2f95b77486','2026-12-18T13:39:12.786Z',NULL,'2026-12-11 13:39:12','2026-12-11 13:41:48','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('db629bc8-2486-4133-b1c9-1aaa4b0416a5','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','cdf943c27470f5a6177783ce7b7afe3c3cbcf66f4085fe6bba3795627b72fc31','2026-12-18T15:54:57.236Z',NULL,'2026-12-11 15:54:57','2026-12-11 15:55:47','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('aa3a0e77-9e85-49d1-9643-75a97857c284','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','c74e644fb6ec255a1fa08f069b2976eb6ea6e8a7287c1a2e802bf944a83327fb','2026-12-18T15:57:15.066Z',NULL,'2026-12-11 15:57:15','2026-12-12 10:03:16','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('853c78a0-cd1f-4d4b-ae10-be738c9dbbf8','eef6a084-4cd5-4670-b2b9-9ac79728d509','45e55b03f5662d8dcc64835d67ee17e8abc4c0ef94facc5db3c7627dc313c60c','2026-12-19T10:03:54.474Z','2026-12-12 10:13:31','2026-12-12 10:03:54','2026-12-12 10:13:25','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('4dbe9e50-87b2-4c02-9f3c-96359e8fd0f6','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','bd4bd86fccd9d1d531bb50bd1defce59ff09cf48a5356efa94f96575fd6c1f32','2026-12-19T10:13:35.933Z',NULL,'2026-12-12 10:13:35','2026-12-12 10:14:25','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('e11ed19b-da59-4ec2-81c5-b10723bd85c7','eef6a084-4cd5-4670-b2b9-9ac79728d509','b3ba4e2d05d9f9b968725abe9ed8f3362173192c352ecab4673f4d46ae68f0dd','2026-12-19T10:15:27.681Z',NULL,'2026-12-12 10:15:27','2026-12-12 10:17:54','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('3c8ac27c-8157-481b-841c-241be8de152e','eef6a084-4cd5-4670-b2b9-9ac79728d509','e7a53a4b7f99908ead35d95b40a73d53a7ce71447f80e9e53f3c13d3f2aabd7c','2026-12-19T10:18:22.756Z',NULL,'2026-12-12 10:18:22','2026-12-12 10:18:23','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('56de82a2-0533-4542-8f7d-d390752eb8cd','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','c03c0bb0f2f3d21c9ac8c7b6803c1dad00f8ff0f0d1c67dfe2b3fd537618da4c','2026-12-19T10:18:51.407Z',NULL,'2026-12-12 10:18:51','2026-12-12 10:18:51','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('c9d4d769-2334-43d7-8013-bd2131d75e3d','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','1720df7a2fd41896e11e0459041f41aea0e0c568b3ed3cd120a28b798bb41f0b','2026-12-19T12:29:30.718Z','2026-12-12 12:33:52','2026-12-12 12:29:30','2026-12-12 12:33:48','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('79278407-aac8-4e48-b027-a3a908403e55','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','3d7eedea2963c8acfa4c0a6f7336acfe7cf1e899f804bfe7bdd7e4fb838ea512','2026-12-19T12:33:58.078Z',NULL,'2026-12-12 12:33:58','2026-12-12 12:34:35','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('5ce74d5d-03c3-42a0-9c80-f02b606834c4','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','d2078fce49ba57ce2afa6665c9adb6ca2a2ec495830516f322463752071be0d0','2026-12-19T12:34:43.220Z',NULL,'2026-12-12 12:34:43','2026-12-12 12:34:43','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('b0c829ef-497a-411d-a22f-b6e2b3e3e920','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','5fbfa87ee437645f45ea139814fc0f09d85505df1ffca432d6fabcdd471a58e4','2026-12-19T12:35:39.645Z',NULL,'2026-12-12 12:35:39','2026-12-12 12:37:14','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('3f9faa49-4f52-46a6-b3c0-562c38654760','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4a7a75c9cd091ae6b27a39154de4eb5f5f5a72544c27fd8a08c2006b70de0a5d','2026-12-19T12:38:03.508Z',NULL,'2026-12-12 12:38:03','2026-12-12 12:38:04','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('11f4e850-5392-4c43-a851-cb655007da54','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','687a36422f5c2e4c1b6405af18473900b8fab1ea8c3d78b25e18de633a730df6','2026-12-20T07:48:06.201Z',NULL,'2026-12-13 07:48:06','2026-12-13 07:51:54','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('003ff239-9e7a-466e-a88c-007e246e91a0','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','a55352f981b1ce63c47aaef4b4f79a9e6e03738c38fcfe39c321ffea8df911f4','2026-12-20T07:53:11.676Z',NULL,'2026-12-13 07:53:11','2026-12-13 07:53:12','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('f9b297ba-c7ad-4ab4-8557-0ad14bb3f995','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','3ece8ef53e9e2c086ec71328c4a8bc578d3dc22db3c95b815319c50bb00175ab','2026-12-20T07:54:16.873Z',NULL,'2026-12-13 07:54:16','2026-12-13 09:13:52','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('2e385a61-0c88-4e5f-b408-292e50c214c6','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','398c26d788768f1cac59c1d2dda6e08dee7b3f5e81391bc4e5708b06df098936','2026-12-20T07:54:39.190Z',NULL,'2026-12-13 07:54:39','2026-12-13 07:57:53','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('3e50d31e-1055-441a-8d76-84c1bd77a0b3','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','0148d064b98b44d08eab8cbbc938c8292939e631735b9f15b7f7a430c0af13a2','2026-12-20T07:59:12.771Z',NULL,'2026-12-13 07:59:12','2026-12-13 08:03:54','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('5f45aef8-b1b7-4c20-9942-4523da5ab92f','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','6a68bc20c48df167ca14ec928710ccd95fa6261967b6fd6b1e8f4ab87b09c12b','2026-12-20T08:05:32.216Z','2026-12-13 08:08:09','2026-12-13 08:05:32','2026-12-13 08:08:06','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('2cec6ac9-6332-4afd-a90a-627e3d35326b','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','19dc08f8e0a8f8ef0134593167abb63b46c213e70bafd55e1135ef68be8f2f28','2026-12-20T08:08:15.691Z',NULL,'2026-12-13 08:08:15','2026-12-13 08:08:16','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('f0a7428a-f3e6-48dd-88be-01fea36e54c6','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','1769f3fa50ea4261ab826e7218e663e9ae39d1309ecc9998300827c05d5d689c','2026-12-20T08:08:39.252Z','2026-12-13 08:09:32','2026-12-13 08:08:39','2026-12-13 08:09:26','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('13c0d58d-8950-4168-960d-d9deb0076645','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','0dff8b258ca9c0a382a140afef05b7bc6c9c06b80db423240bd9f1070088f81c','2026-12-20T08:09:52.859Z','2026-12-13 08:16:05','2026-12-13 08:09:52','2026-12-13 08:16:00','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('9512f49b-3236-460f-add9-abeeef5087ed','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','8ad62c50f4857a58b060ec7fd4bec3dc4338d4a8cba59f3cf98bbb5d58105bb7','2026-12-20T08:16:15.826Z','2026-12-13 08:34:13','2026-12-13 08:16:15','2026-12-13 08:34:10','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('365c1c5a-1f62-49d5-9338-c9d566d5e507','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','e8af4bbe2dae0ddb103f0873b8dd2affa7d83a97ed888c48aad7a939f177a8db','2026-12-20T08:34:17.736Z','2026-12-13 08:35:49','2026-12-13 08:34:17','2026-12-13 08:35:42','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('e877efdc-9732-4520-bc12-e202922c8adb','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','c3fae4a2c3e4e3651dc43daf98867b64586bf3dadf606945ee6db3ef6139d003','2026-12-20T08:36:31.796Z',NULL,'2026-12-13 08:36:31','2026-12-13 08:38:04','14.188.195.101','Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('bb8b9e35-98f6-423e-8b8b-5a6411520544','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','21b693fa43ede4053b09453077f51174abb3ba835d6674f851e14cc28cbf3f2c','2026-12-20T08:38:19.402Z',NULL,'2026-12-13 08:38:19','2026-12-13 08:39:42','14.188.195.101','Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('e4f798f2-1497-4161-a142-4032f3f90b8a','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','ade0683c744430575eb4591533906d08814096007e366db9939289cf570ddb97','2026-12-20T08:41:10.428Z',NULL,'2026-12-13 08:41:10','2026-12-13 08:41:39','14.188.195.101','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/159 Version/11.1.1 Safari/605.1.15');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('561db915-1c58-450c-8787-1c4e9e91f3c4','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','7b553dfdb52b83f26dc27b01a19a7cc8b0feda42e23ee353d4d374109797186b','2026-12-20T09:24:46.036Z',NULL,'2026-12-13 09:24:46','2026-12-13 09:25:06','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('c4eac684-2854-48b8-b035-16d6e6735bd2','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','96f5e8e18e79fb981ae9fff52aff89eb3f17cfd0cb6d5f711729209137f79bcf','2026-12-20T10:23:41.809Z','2026-12-13 10:24:25','2026-12-13 10:23:41','2026-12-13 10:24:21','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('ff80d7d4-2707-47d8-9874-ac1643a73476','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','c7fef389696ce88f7b7557fcb7e08445d9585921b3e905bd1e5cd8dc23a8eae0','2026-12-20T10:24:34.295Z','2026-12-13 10:25:50','2026-12-13 10:24:34','2026-12-13 10:25:43','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('70ef9b52-e78f-4005-a2cd-2ed6dc42665f','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','85c1f24022d678d3da8b162e41c780852345aa185849a8c4198b9ee17599cc2a','2026-12-20T10:26:13.854Z','2026-12-13 10:27:42','2026-12-13 10:26:13','2026-12-13 10:27:37','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('99b60d7e-4e9a-4f3f-b5b1-e7e5c394e7a5','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','87535d19775e22709c441fb3fbde5ed798908d59e21bc21ca6f65b3e80796fb1','2026-12-20T10:27:53.267Z',NULL,'2026-12-13 10:27:53','2026-12-13 10:58:10','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('e1dc6821-566f-49ad-9cb3-87562a253fc8','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','7677942db82d6c8cd2655e27627ae2abbb0ccdf8d89914a922737c96e8f70737','2026-12-20T10:59:01.854Z',NULL,'2026-12-13 10:59:01','2026-12-13 10:59:29','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('d8825aa0-ead8-4c6d-825b-e67f7eab1bc1','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','6bf94fd5bc934c6e8314cadac942e1d79beb60c9809a0f128efcb00eaf059d5c','2026-12-20T11:00:33.201Z',NULL,'2026-12-13 11:00:33','2026-12-13 11:01:29','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('0d1cfb26-c6e0-4d1e-b363-160ad16874b7','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','a5a32b4e8758e89efe5a52a26d7820f402986164f23e0ac03baa7ccf7c8ac25b','2026-12-20T11:01:54.499Z',NULL,'2026-12-13 11:01:54','2026-12-13 11:02:46','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
INSERT INTO "user_sessions" ("id","user_id","session_token_hash","expires_at","revoked_at","created_at","last_seen_at","ip_address","user_agent") VALUES('3a27526d-c70a-4f14-a12c-052a64196a03','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','c77eac8410978c8b9e8458efd5c9bc60ad70b35d6d27407b14afde7155539c0c','2026-12-20T11:28:28.086Z',NULL,'2026-12-13 11:28:28','2026-12-13 11:29:45','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36');
CREATE TABLE security_audit_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    event_type TEXT NOT NULL,
    description TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE SET NULL
);
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('cbdc44e6-1edb-4615-b158-c016f54623cb','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.184.3.64','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-04 01:19:25');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('a7c4a32f-67e7-4540-8a1a-8bb6f944868d','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.184.3.64','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-04 01:19:46');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('9c9a9e99-2546-44b1-96c8-766cb599f7d6','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.184.3.64','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-04 01:21:34');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('d08642a8-bc3a-4af4-8db1-e9f9bcb51b2c','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.184.3.64','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-04 01:25:48');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('a4f56eec-137b-4ab4-980a-6a5bbb50e920','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.184.3.64','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-04 03:53:39');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('7acc30d9-f164-4d75-b992-0860c26c739a','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','2401:d800:f44:9a0b:2416:68b5:63fe:cc2a','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158 Version/11.1.1 Safari/605.1.15','2026-12-04 04:11:58');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('1af887ca-f6a7-484b-8a29-68148ea95cd8','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-06 13:04:23');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('3587202e-cbaf-4ab8-a814-164517352f0c','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-06 13:39:58');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('7e335c3e-0fa5-4384-b941-e2813a9f6df3','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-06 14:02:25');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('e640fdda-d349-4d67-912d-5a1399db38cf','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-06 14:02:47');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('ec929e2f-ab4d-42c0-8057-c248a34d50bf','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-06 14:05:19');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('584c75f6-324c-47e9-8b5f-b78ae8d58156','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-06 14:05:34');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('f510f44a-2d81-4bfe-b905-952b6a702fac','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-06 14:05:52');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('6eb16c2e-69a0-413e-b999-757ff25513ff','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-06 14:17:21');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('5bd1d15c-2ab5-4b1f-a28a-e79e3d889a2d','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_logout','Đăng xuất tài khoản','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-06 14:17:53');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('91998695-6718-4dd5-a2f3-ad17c238f4f1','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-06 14:18:15');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('a6053b75-dca9-4046-8312-1205ba0e9702','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_logout','Đăng xuất tài khoản','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-06 14:20:29');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('dbf7495f-f4bd-4523-aa2b-7af7917483bd','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-07 08:17:56');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('4969fe7959cff1e84e61d9b4f737a5f3','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','super_admin_bootstrap_exception','One-time initial Super Admin bootstrap by project owner; no independent witness available. Owner-approved exception. Target: tranvandinh1281984@gmail.com.',NULL,'Cloudflare D1 CLI bootstrap','2026-12-08 03:43:16');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('606ef740-c5a7-42fb-a645-94ab22a48d12','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','2401:d800:b6:57c:f887:8de3:c6f8:5c5b','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158 Version/11.1.1 Safari/605.1.15','2026-12-08 04:17:55');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('645a396c-221b-48ab-b978-48ad498cbb34','eef6a084-4cd5-4670-b2b9-9ac79728d509','account_login','Đăng nhập bằng email thành công','2401:d800:b6:57c:f887:8de3:c6f8:5c5b','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158 Version/11.1.1 Safari/605.1.15','2026-12-08 04:31:57');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('9445c670-a0ae-42b1-97e8-f66201a1dfc0','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','2401:d800:b6:57c:f887:8de3:c6f8:5c5b','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/158 Version/11.1.1 Safari/605.1.15','2026-12-08 04:33:17');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('4ff6b145-7b6a-4f3e-8e16-b00de12417e3','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 04:41:55');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('7265032b-181d-4454-ba65-15bdbe2f5e9f','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 07:04:18');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('bdc252f1-7d68-4875-bba2-6fa085797bce','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 07:05:32');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('da33846f-0347-45f8-9ebb-2e0a06aabd75','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 07:06:36');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('c27ee2e5-6593-48ff-94eb-896814b77eb9','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 07:08:24');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('a4d60aa1-8e8d-4608-a2a3-32d45410158f','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_logout','Đăng xuất tài khoản','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 07:11:01');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('af658714-1b0d-4e4e-9d7e-03ce90eee2be','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 07:11:05');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('afe05683-e223-4687-99e1-fd50c7fc827c','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 07:39:19');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('6c63bfc2-7508-4951-a338-e56e0b0fe482','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 07:56:14');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('c2512a81-83b3-4d40-b9b8-f50f7cd28427','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 08:46:01');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('29388285-908a-440e-a54d-1522d8b77957','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_step_up_succeeded','Xác thực lại cho thao tác quản trị thành công.','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 08:48:31');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('bbd008c3-fa3a-40dd-a75a-fc0468f32aa6','eef6a084-4cd5-4670-b2b9-9ac79728d509','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 08:51:08');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('2ae2d5f8-554d-489f-b5e2-ed74d3cf6eda','eef6a084-4cd5-4670-b2b9-9ac79728d509','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 08:52:56');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('edc82ed2-486f-47ce-a01c-953696ef5f4c','eef6a084-4cd5-4670-b2b9-9ac79728d509','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 12:38:28');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('a3b7f81e-81e2-423d-867e-82cb68facaf7','eef6a084-4cd5-4670-b2b9-9ac79728d509','account_logout','Đăng xuất tài khoản','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 12:39:48');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('6a678f60-290f-42b4-9347-5d3c7435dc06','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 12:39:56');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('9d6c458d-9116-484a-8768-f53ebd731a50','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_step_up_succeeded','Xác thực lại cho thao tác quản trị thành công.','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 12:43:00');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('82cd7975-d5c1-49dc-a73b-946f3936af06','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_step_up_succeeded','Xác thực lại cho thao tác quản trị thành công.','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 12:43:08');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('e9285550-2127-4e54-bb51-8acfc3193ad7','eef6a084-4cd5-4670-b2b9-9ac79728d509','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-08 15:57:16');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('add3c6df-1eb3-447b-b7a5-4b6c89ed20af','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1','2026-12-08 23:24:04');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('0fcb8bd0-11c6-4e83-855d-97bcc3d795b4','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-09 01:51:47');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('d0cf457b-5ea6-4bb5-a4f7-bd84bf307f2d','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-09 01:57:13');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('d407eab8-21dd-406e-8b98-aeb87fea54e2','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-09 02:22:28');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('6dcf4cfe-0a55-4d6f-860b-9465f148c71d','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_step_up_succeeded','Xác thực lại cho thao tác quản trị thành công.','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-09 02:29:47');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('bf208cd7-834b-41e4-abc8-72d705199b6a','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-09 02:36:29');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('9093a0a5-b82b-4e13-a6e4-4a298f478d1c','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-09 02:37:56');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('2a1ec53e-7bc6-46c4-9746-6e23f8fe0a0e','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-09 13:43:38');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('b50276cb-f393-4bc0-932e-2fbcd0baab2b','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_step_up_succeeded','Xác thực lại cho thao tác quản trị thành công.','113.191.167.29','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-09 13:45:02');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('8524adff-0046-4fa5-815d-b92c683ce11a','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','2401:d800:b4:5210:4d7b:5dd5:b0e6:c048','Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1','2026-12-10 00:30:10');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('216e507d-d5fd-4a95-a9ff-e444a4ce8773','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','2401:d800:b4:5210:4d7b:5dd5:b0e6:c048','Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1','2026-12-10 00:33:41');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('9c252fe9-d826-41e4-b01b-0818f6da5677','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','2401:d800:b4:5210:4d7b:5dd5:b0e6:c048','Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1','2026-12-10 01:31:33');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('2838f493-e129-43a7-aeb6-a5e97f0c8e0b','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','2401:d800:b4:5210:71d3:c301:89a0:4f1c','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-10 04:32:14');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('e7fcb53e-8529-4465-bb1c-3b95305b6afb','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_step_up_succeeded','Xác thực lại cho thao tác quản trị thành công.','2401:d800:b4:5210:71d3:c301:89a0:4f1c','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-10 04:33:40');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('92ec55f5-8ba0-4eb3-883e-d9157094643c','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','2401:d800:b4:5210:4d7b:5dd5:b0e6:c048','Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1','2026-12-10 05:51:23');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('91373b37-08cb-4793-92b0-54344db0885b','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-10 06:48:37');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('2144e6ad-a7f7-4fc5-b864-6ab4bf260548','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-10 07:11:05');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('fca3afc9-3232-4d4d-9e69-2218fd0c3809','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-10 15:42:56');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('8f37422f-b0e7-4388-a7b4-0b50951ed7e2','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-11 03:09:31');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('cb388893-ed0e-468f-a84a-5ad560952c7a','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_pricing_updated','{"action":"global_pricing_settings_updated","before":{"pricingMode":"OKX_REFERENCE","displayMode":"PI","enabled":false,"fixedVndPerPi":null,"usdtVndRate":"25000","roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":60,"version":21,"updatedAt":"2026-12-10 23:54:30"},"after":{"pricingMode":"OKX_REFERENCE","displayMode":"PI","enabled":false,"fixedVndPerPi":null,"usdtVndRate":"25000","roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":60,"version":21,"updatedAt":"2026-12-10 23:54:30"}}','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-11 03:10:10');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('b0948abb-74dd-4387-a8b0-eb7ff1dbdbc0','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-11 03:12:10');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('63710fb1-dee3-4d6c-8697-631c2084e3f5','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_logout','Đăng xuất tài khoản','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-11 03:12:13');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('c8300966-ab3f-410c-84d6-e655613f0501','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-11 03:12:24');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('e3078973-eefa-4e5b-bbc6-c60234ee76f6','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_pricing_updated','{"action":"global_pricing_settings_updated","before":{"pricingMode":"OKX_REFERENCE","displayMode":"BOTH","enabled":false,"fixedVndPerPi":null,"usdtVndRate":"26000","roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":60,"version":24,"updatedAt":"2026-12-11 03:11:50"},"after":{"pricingMode":"OKX_REFERENCE","displayMode":"BOTH","enabled":false,"fixedVndPerPi":null,"usdtVndRate":"26000","roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":60,"version":24,"updatedAt":"2026-12-11 03:11:50"}}','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-11 03:13:01');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('27cae30b-a091-4b59-bde2-b9021cd71ecc','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_logout','Đăng xuất tài khoản','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-11 03:13:21');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('2d25f1b3-1228-4e8e-b917-4e4687ffb642','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-11 03:13:26');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('52bcee45-75ae-483f-a3f4-1f3d91e526aa','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_logout','Đăng xuất tài khoản','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-11 03:14:39');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('da583281-662e-41e7-962e-08359ea23224','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-11 03:14:49');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('8d4c85a8-253a-4330-bb80-5286ec1201a1','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_pricing_updated','{"action":"global_pricing_settings_updated","before":{"pricingMode":"FIXED","displayMode":"BOTH","enabled":false,"fixedVndPerPi":"1200","usdtVndRate":null,"roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":60,"version":25,"updatedAt":"2026-12-11 03:14:22"},"after":{"pricingMode":"FIXED","displayMode":"BOTH","enabled":false,"fixedVndPerPi":"1200","usdtVndRate":null,"roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":60,"version":25,"updatedAt":"2026-12-11 03:14:22"}}','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-11 03:15:37');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('499c0e25-0475-4106-9199-c87d7db97571','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_step_up_succeeded','Xác thực lại cho thao tác quản trị thành công.','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-11 04:00:19');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('33fec371-a564-4f02-8ac1-fe559c2ff6a3','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_step_up_succeeded','Xác thực lại cho thao tác quản trị thành công.','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-11 07:06:32');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('57ddd0b5-b080-4397-9a3d-7c62c4c284f8','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_step_up_succeeded','Xác thực lại cho thao tác quản trị thành công.','113.186.116.26','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36','2026-12-11 07:27:04');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('7d86351c-4254-4957-a121-3dc10ca462fb','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-11 10:58:05');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('b3b99817-c9a5-453c-9893-b3b88d790bfd','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_pricing_updated','{"action":"global_pricing_settings_updated","before":{"pricingMode":"FIXED","displayMode":"BOTH","enabled":false,"fixedVndPerPi":"1200","usdtVndRate":null,"roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":60,"version":25,"updatedAt":"2026-12-11 03:14:22"},"after":{"pricingMode":"FIXED","displayMode":"BOTH","enabled":false,"fixedVndPerPi":"1200","usdtVndRate":null,"roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":60,"version":25,"updatedAt":"2026-12-11 03:14:22"}}','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-11 10:58:29');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('750b02cb-6acf-463c-a5e1-38e9f5718969','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_step_up_succeeded','Xác thực lại cho thao tác quản trị thành công.','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-11 10:59:18');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('a89728ca-af5d-4ec9-8912-e8ec3ca13b33','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-11 13:05:57');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('af6bdbdb-080e-4e83-a0d7-12ab26e14252','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-11 13:39:12');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('b02a3e9e-9275-4aec-ba0c-788434aa6796','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_step_up_succeeded','Xác thực lại cho thao tác quản trị thành công.','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-11 13:42:17');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('3219de75-ab00-4070-a61c-e421f482f63b','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-11 15:54:57');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('2dddfa4d-36ac-4ea2-a07a-03dcbce7a951','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_step_up_succeeded','Xác thực lại cho thao tác quản trị thành công.','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-11 15:56:17');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('cddf420d-09fa-4145-b95c-389a43319aa6','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-11 15:57:15');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('d09e51c2-e4b9-4b9b-8cd3-ba905a1d79af','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_step_up_failed','Xác thực lại cho thao tác quản trị thất bại.','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-11 16:02:04');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('cf298cb8-ff7e-49f1-a97a-037887b38e0e','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_step_up_succeeded','Xác thực lại cho thao tác quản trị thành công.','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-11 16:02:17');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('be3ec850-622f-4864-8507-cc296bed394e','eef6a084-4cd5-4670-b2b9-9ac79728d509','account_login','Đăng nhập bằng email thành công','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-12 10:03:54');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('db6c7bcf-8d84-42d3-b900-4ee8d085963a','eef6a084-4cd5-4670-b2b9-9ac79728d509','account_logout','Đăng xuất tài khoản','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-12 10:13:31');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('6ba60438-c813-47e9-b320-6076dc1c26f5','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-12 10:13:35');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('85cca6bb-f41f-4a93-beb2-222b74992bb0','eef6a084-4cd5-4670-b2b9-9ac79728d509','account_login','Đăng nhập bằng email thành công','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-12 10:15:27');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('c990b9d6-65fa-4757-81b6-6f2341a6481a','eef6a084-4cd5-4670-b2b9-9ac79728d509','account_login','Đăng nhập bằng email thành công','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-12 10:18:22');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('4adf67f2-6c6b-43d1-b80e-76f8aa2ed8f0','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-12 10:18:51');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('e4d14c12-e30d-4599-a4ea-48d191dd4f6d','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-12 12:29:30');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('25eb80d1-2fdb-4a22-a12a-3baa9e15485a','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_logout','Đăng xuất tài khoản','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-12 12:33:52');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('0188600c-7224-421b-96fb-8b566433b28d','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-12 12:33:58');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('8e95c443-a17c-4647-954e-64b74ba5bab0','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-12 12:34:43');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('daca6aba-b82c-4e6f-9bc2-804867788d84','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-12 12:35:39');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('0f1535b2-4c01-4a10-a5d2-ed3965173e6f','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_pricing_updated','{"action":"global_pricing_settings_updated","before":{"pricingMode":"OKX_REFERENCE","displayMode":"PI","enabled":false,"fixedVndPerPi":null,"usdtVndRate":"26000","roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":60,"version":29,"updatedAt":"2026-12-12 12:35:12"},"after":{"pricingMode":"OKX_REFERENCE","displayMode":"PI","enabled":false,"fixedVndPerPi":null,"usdtVndRate":"26000","roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":60,"version":29,"updatedAt":"2026-12-12 12:35:12"}}','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-12 12:36:07');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('8a1e04f1-6149-4b3f-83c1-8498d2485270','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','123.27.32.71','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-12 12:38:03');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('59aef5c6-0adc-4b39-9797-c62fc83f288c','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 07:48:06');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('82b299ca-d90c-463c-87b5-88e89082c996','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_pricing_updated','{"action":"global_pricing_settings_updated","before":{"pricingMode":"OKX_REFERENCE","displayMode":"PI","enabled":false,"fixedVndPerPi":null,"usdtVndRate":"26000","roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":60,"version":29,"updatedAt":"2026-12-12 12:35:12"},"after":{"pricingMode":"OKX_REFERENCE","displayMode":"PI","enabled":false,"fixedVndPerPi":null,"usdtVndRate":"26000","roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":60,"version":29,"updatedAt":"2026-12-12 12:35:12"}}','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 07:49:20');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('e86cf051-bee9-4a4e-8b4f-e6404daa9194','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 07:53:11');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('ce32bc58-cf0b-424e-928a-91087bcb093f','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 07:54:16');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('f6e74778-bacd-4a27-bd9a-dd9c3d615ab8','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 07:54:39');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('4abdea9c-1e38-4448-b82c-b9052f259767','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 07:59:12');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('c7f4df4d-de5e-4f10-9ffe-f95b96034d89','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','account_registered','Đăng ký tài khoản bằng email và yêu cầu xác minh OTP','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 08:04:43');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('0ef33562-2697-414b-8216-84ffb96f39bb','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 08:05:32');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('a1667792-e11b-422b-951c-a70ca90abf6b','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','account_logout','Đăng xuất tài khoản','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 08:08:09');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('34e22bda-781d-412f-950f-24c29cf4eba2','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 08:08:15');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('5c1aec21-0204-4b73-84ff-15e05c88bf47','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 08:08:39');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('f03f5dd6-95a1-4db6-b069-626775623db6','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_logout','Đăng xuất tài khoản','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 08:09:32');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('3a78c67a-d477-4426-9068-72e4db1b1551','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 08:09:52');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('08813ce2-bf90-4494-8ec4-d55c6145f1f5','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','account_logout','Đăng xuất tài khoản','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 08:16:05');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('ba2f35f2-e63f-4456-8b6b-8d2adcd78062','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 08:16:15');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('90190544-d419-4ec6-9aeb-271c1ee75ee3','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_logout','Đăng xuất tài khoản','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 08:34:13');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('804f71ed-f940-46f2-9b71-ce2b2f403ab4','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 08:34:17');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('267ba426-5dc0-48a1-ab5a-cf11c219177d','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_logout','Đăng xuất tài khoản','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 08:35:49');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('503e5dcd-36cc-43cc-b9d0-92e1cf916708','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1','2026-12-13 08:36:31');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('a2819057-1c4e-4ec2-92ec-f106d2f24899','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1','2026-12-13 08:38:19');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('c0c30d81-d77e-456f-8059-a71d880f481e','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/159 Version/11.1.1 Safari/605.1.15','2026-12-13 08:41:10');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('bb510596-c23b-4511-ab14-5b092cd21cd4','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_pricing_updated','{"action":"global_pricing_settings_updated","before":{"pricingMode":"OKX_REFERENCE","displayMode":"BOTH","enabled":true,"fixedVndPerPi":null,"usdtVndRate":"26500","roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":70,"version":32,"updatedAt":"2026-12-13 08:39:32"},"after":{"pricingMode":"OKX_REFERENCE","displayMode":"BOTH","enabled":true,"fixedVndPerPi":null,"usdtVndRate":"26500","roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":70,"version":32,"updatedAt":"2026-12-13 08:39:32"}}','14.188.195.101','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/159 Version/11.1.1 Safari/605.1.15','2026-12-13 08:41:30');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('558f1856-f986-4ce1-89ef-368455c9b332','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 09:24:46');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('f5bb65cb-1b50-40d3-8324-4c106b89736d','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_pricing_updated','{"action":"global_pricing_settings_updated","before":{"pricingMode":"OKX_REFERENCE","displayMode":"BOTH","enabled":true,"fixedVndPerPi":null,"usdtVndRate":"26500","roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":70,"version":32,"updatedAt":"2026-12-13 08:39:32"},"after":{"pricingMode":"OKX_REFERENCE","displayMode":"BOTH","enabled":true,"fixedVndPerPi":null,"usdtVndRate":"26500","roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":70,"version":32,"updatedAt":"2026-12-13 08:39:32"}}','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 09:25:00');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('c0938d59-e449-48b7-96da-f2e9d4cf8a61','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 10:23:41');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('f53e34b7-a0e5-4c53-b348-eec2d62718d0','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_logout','Đăng xuất tài khoản','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 10:24:25');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('017fd134-59df-4a7f-8ef4-a71de47b2e90','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 10:24:34');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('9af50f5e-481f-463e-a354-cb81e798ecbe','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_pricing_updated','{"action":"global_pricing_settings_updated","before":{"pricingMode":"OKX_REFERENCE","displayMode":"BOTH","enabled":true,"fixedVndPerPi":null,"usdtVndRate":"26500","roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":70,"version":32,"updatedAt":"2026-12-13 08:39:32"},"after":{"pricingMode":"OKX_REFERENCE","displayMode":"BOTH","enabled":true,"fixedVndPerPi":null,"usdtVndRate":"26500","roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":70,"version":32,"updatedAt":"2026-12-13 08:39:32"}}','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 10:24:53');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('b1bf0439-9e45-4662-8bce-82e683baeb1f','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_logout','Đăng xuất tài khoản','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 10:25:50');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('1c7a51aa-b3f5-4fc1-8a5e-d219a1458fe1','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 10:26:13');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('8ae18c56-895f-4f8f-b3d4-55d4e334ab0e','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','account_logout','Đăng xuất tài khoản','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 10:27:42');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('78b73203-4340-4ddf-a5a8-52f3956a3c6d','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 10:27:53');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('2de9b75f-02d9-4501-b3f0-d09c5e2a9a20','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 10:59:01');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('b8319c7c-c96d-4c83-a847-a5583dc17349','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin_pricing_updated','{"action":"global_pricing_settings_updated","before":{"pricingMode":"OKX_REFERENCE","displayMode":"BOTH","enabled":true,"fixedVndPerPi":null,"usdtVndRate":"26500","roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":70,"version":32,"updatedAt":"2026-12-13 08:39:32"},"after":{"pricingMode":"OKX_REFERENCE","displayMode":"BOTH","enabled":true,"fixedVndPerPi":null,"usdtVndRate":"26500","roundingMode":"ceil","piDecimals":6,"marketMaxAgeSeconds":70,"version":32,"updatedAt":"2026-12-13 08:39:32"}}','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 10:59:21');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('088f8343-b461-4ed3-a260-dcd8e6517da5','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 11:00:33');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('60951e66-a520-47b3-b2ab-5787a2a5acc1','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 11:01:54');
INSERT INTO "security_audit_logs" ("id","user_id","event_type","description","ip_address","user_agent","created_at") VALUES('9f268611-7d6e-4a6f-ac15-cbefdbecfb23','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','account_login','Đăng nhập bằng email thành công','14.188.195.101','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36','2026-12-13 11:28:28');
CREATE TABLE seller_applications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    applicant_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    identity_number TEXT,
    business_type TEXT NOT NULL DEFAULT 'individual'
        CHECK (business_type IN (
            'individual',
            'household_business',
            'company',
            'cooperative'
        )),
    business_name TEXT,
    tax_code TEXT,
    description TEXT,
    application_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (application_status IN (
            'pending',
            'under_review',
            'approved',
            'rejected',
            'withdrawn'
        )),
    submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TEXT,
    reviewed_by TEXT,
    rejection_reason TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id),

    FOREIGN KEY (reviewed_by)
        REFERENCES users(id)
);
INSERT INTO "seller_applications" ("id","user_id","applicant_name","phone","email","identity_number","business_type","business_name","tax_code","description","application_status","submitted_at","reviewed_at","reviewed_by","rejection_reason","created_at","updated_at") VALUES('d6a9289d-fbb1-4b08-bdbd-f396eea28a26','eef6a084-4cd5-4670-b2b9-9ac79728d509','Văn Dĩnh Trần','096 1256384','dinhtienty1984@gmail.com',NULL,'individual','Nhân lạc đỏ',NULL,NULL,'approved','2026-12-08 04:32:36','2026-12-08T08:46:36.028Z','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'2026-12-08 04:32:36','2026-12-08 08:46:36');
INSERT INTO "seller_applications" ("id","user_id","applicant_name","phone","email","identity_number","business_type","business_name","tax_code","description","application_status","submitted_at","reviewed_at","reviewed_by","rejection_reason","created_at","updated_at") VALUES('f8751142-e0dc-4157-874e-d3c991993dd1','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','Văn Dĩnh Trần','096 1256384','tranvandinh1281984@gmail.com',NULL,'individual','Nhân lạc đỏ',NULL,NULL,'approved','2026-12-08 04:36:24','2026-12-08T08:46:51.565Z','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'2026-12-08 04:36:24','2026-12-08 08:46:51');
INSERT INTO "seller_applications" ("id","user_id","applicant_name","phone","email","identity_number","business_type","business_name","tax_code","description","application_status","submitted_at","reviewed_at","reviewed_by","rejection_reason","created_at","updated_at") VALUES('467a0059-7d25-4f11-be4b-e48c5ee3cc72','eef6a084-4cd5-4670-b2b9-9ac79728d509','Trần Văn Dĩnh','0961256384','dinhtienty1984@gmail.com',NULL,'individual','hợp tác xã nông nghiệp',NULL,NULL,'approved','2026-12-08 16:00:31','2026-12-11T22:30:12.876Z','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'2026-12-08 16:00:31','2026-12-11 22:30:12');
INSERT INTO "seller_applications" ("id","user_id","applicant_name","phone","email","identity_number","business_type","business_name","tax_code","description","application_status","submitted_at","reviewed_at","reviewed_by","rejection_reason","created_at","updated_at") VALUES('922476c9-9405-4688-9fd6-9d89acb48ac2','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','Tạ Thị Thùy','0383004261','tranvandinh19842012@gmail.com',NULL,'individual','Chuyên  hàng nông sản',NULL,NULL,'approved','2026-12-13 08:07:59','2026-12-13T08:09:02.194Z','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'2026-12-13 08:07:59','2026-12-13 08:09:02');
CREATE TABLE shops (
    id TEXT PRIMARY KEY,
    owner_user_id TEXT NOT NULL UNIQUE,
    application_id TEXT NOT NULL UNIQUE,
    shop_name TEXT NOT NULL,
    shop_slug TEXT NOT NULL UNIQUE,
    shop_logo_url TEXT,
    shop_banner_url TEXT,
    shop_description TEXT,
    business_type TEXT NOT NULL DEFAULT 'individual'
        CHECK (business_type IN (
            'individual',
            'household_business',
            'company',
            'cooperative'
        )),
    contact_name TEXT NOT NULL,
    contact_phone TEXT NOT NULL,
    contact_email TEXT,
    country TEXT NOT NULL DEFAULT 'Vietnam',
    province TEXT NOT NULL,
    district TEXT,
    ward TEXT,
    street_address TEXT NOT NULL,
    postal_code TEXT,
    shop_status TEXT NOT NULL DEFAULT 'active'
        CHECK (shop_status IN (
            'active',
            'paused',
            'suspended',
            'closed'
        )),
    approved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (owner_user_id)
        REFERENCES users(id),

    FOREIGN KEY (application_id)
        REFERENCES seller_applications(id)
);
INSERT INTO "shops" ("id","owner_user_id","application_id","shop_name","shop_slug","shop_logo_url","shop_banner_url","shop_description","business_type","contact_name","contact_phone","contact_email","country","province","district","ward","street_address","postal_code","shop_status","approved_at","created_at","updated_at") VALUES('fcbdfc63-428f-4722-aaf9-a4b0c73db0da','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','f8751142-e0dc-4157-874e-d3c991993dd1','Nhân lạc đỏ','nhan-lac-do-88b9eed4',NULL,NULL,'chuyên cung cấp các loại ngũ cốc','individual','Văn Dĩnh Trần','096 1256384','tranvandinh1281984@gmail.com','Vietnam','Hưng Yên',NULL,'Thái Ninh','Thôn Tân Hưng',NULL,'active','2026-12-08T08:46:51.565Z','2026-12-09 01:53:06','2026-12-09 01:53:31');
INSERT INTO "shops" ("id","owner_user_id","application_id","shop_name","shop_slug","shop_logo_url","shop_banner_url","shop_description","business_type","contact_name","contact_phone","contact_email","country","province","district","ward","street_address","postal_code","shop_status","approved_at","created_at","updated_at") VALUES('facb511a-b496-43f0-b8ab-1de0f876fe78','eef6a084-4cd5-4670-b2b9-9ac79728d509','467a0059-7d25-4f11-be4b-e48c5ee3cc72','hợp tác xã nông nghiệp','hop-tac-xa-nong-nghiep-38f227d0',NULL,NULL,replace('# 🌾 GIAN HÀNG NÔNG SẢN QUÊ HƯƠNG\n\n**Mang hương vị quê nhà đến mọi miền Tổ quốc!**\n\nChào mừng quý khách đến với gian hàng Nông sản quê hương – nơi giới thiệu và cung cấp những sản phẩm nông nghiệp mang đậm hương vị truyền thống của vùng quê Việt Nam.\n\nGian hàng chuyên kinh doanh các loại nông sản địa phương, được tuyển chọn từ những vùng sản xuất nông nghiệp, gắn liền với bàn tay lao động cần cù và kinh nghiệm canh tác của người nông dân.\n\n**Sản phẩm của chúng tôi gồm:**\n- Các loại lạc, đậu và hạt nông sản.\n- Nông sản khô và thực phẩm truyền thống.\n- Đặc sản quê hương vùng ven biển.\n- Các sản phẩm nông nghiệp theo mùa.\n\n**Cam kết của gian hàng:**\n- Chú trọng nguồn gốc và xuất xứ sản phẩm.\n- Tôn trọng chất lượng và giá trị nông sản quê hương.\n- Thông tin sản phẩm rõ ràng, trung thực.\n- Phục vụ khách hàng tận tình, chu đáo.\n- Hướng tới hợp tác lâu dài với người tiêu dùng.\n\nChúng tôi mong muốn đưa những sản phẩm nông nghiệp chất lượng từ quê hương đến gần hơn với người tiêu dùng trên khắp mọi miền đất nước.\n\n**NÔNG SẢN QUÊ HƯƠNG – SẢN PHẨM CHÂN THẬT, GIÁ TRỊ BỀN LÂU!**\n\nCảm ơn quý khách đã tin tưởng, lựa chọn và đồng hành cùng gian hàng!','\n',char(10)),'individual','Trần Văn Dĩnh','0961256384','dinhtienty1984@gmail.com','Vietnam','Hưng Yên',NULL,'Thái Ninh','Thôn  Tân Hưng, Thái Ninh, Hưng Yên',NULL,'active','2026-12-11T22:30:12.876Z','2026-12-12 10:08:33','2026-12-12 10:16:41');
INSERT INTO "shops" ("id","owner_user_id","application_id","shop_name","shop_slug","shop_logo_url","shop_banner_url","shop_description","business_type","contact_name","contact_phone","contact_email","country","province","district","ward","street_address","postal_code","shop_status","approved_at","created_at","updated_at") VALUES('66f2c356-0cb9-4074-a377-3f566b17458a','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','922476c9-9405-4688-9fd6-9d89acb48ac2','Chuyên  hàng nông sản','chuyen-hang-nong-san-cc6ef314',NULL,NULL,'Hàng nông sản chất lượng','individual','Tạ Thị Thùy','0383004261','tranvandinh19842012@gmail.com','Vietnam','Hưng Yên',NULL,'Thái Ninh','Thôn  Tân Hưng, Thái Ninh, Hưng Yên',NULL,'active','2026-12-13T08:09:02.194Z','2026-12-13 08:10:55','2026-12-13 08:10:55');
CREATE TABLE seller_application_reviews (
    id TEXT PRIMARY KEY,
    application_id TEXT NOT NULL,
    reviewer_user_id TEXT NOT NULL,
    action TEXT NOT NULL
        CHECK (action IN (
            'submitted',
            'under_review',
            'approved',
            'rejected',
            'withdrawn',
            'reopened'
        )),
    review_note TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (application_id)
        REFERENCES seller_applications(id),

    FOREIGN KEY (reviewer_user_id)
        REFERENCES users(id)
);
INSERT INTO "seller_application_reviews" ("id","application_id","reviewer_user_id","action","review_note","created_at") VALUES('6885f56d-ce5d-49ad-9a95-8d03c385f813','d6a9289d-fbb1-4b08-bdbd-f396eea28a26','eef6a084-4cd5-4670-b2b9-9ac79728d509','submitted',NULL,'2026-12-08 04:32:36');
INSERT INTO "seller_application_reviews" ("id","application_id","reviewer_user_id","action","review_note","created_at") VALUES('d0569688-f335-4caa-86b6-9861553ebb1f','f8751142-e0dc-4157-874e-d3c991993dd1','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','submitted',NULL,'2026-12-08 04:36:24');
INSERT INTO "seller_application_reviews" ("id","application_id","reviewer_user_id","action","review_note","created_at") VALUES('99f0d148-8f1a-49da-b908-d41a42dd29d9','d6a9289d-fbb1-4b08-bdbd-f396eea28a26','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','approved','Hồ sơ đảm bảo yêu cầu','2026-12-08 08:46:36');
INSERT INTO "seller_application_reviews" ("id","application_id","reviewer_user_id","action","review_note","created_at") VALUES('71bf576b-4056-4a09-99ce-ab53a12a87a7','f8751142-e0dc-4157-874e-d3c991993dd1','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','approved','Hồ sơ đảm bảo yêu cầu','2026-12-08 08:46:51');
INSERT INTO "seller_application_reviews" ("id","application_id","reviewer_user_id","action","review_note","created_at") VALUES('850a119e-4551-4431-921c-a69f9e74f65e','467a0059-7d25-4f11-be4b-e48c5ee3cc72','eef6a084-4cd5-4670-b2b9-9ac79728d509','submitted',NULL,'2026-12-08 16:00:31');
INSERT INTO "seller_application_reviews" ("id","application_id","reviewer_user_id","action","review_note","created_at") VALUES('b6ada4d1-805e-4092-8403-21c748d0c2b4','467a0059-7d25-4f11-be4b-e48c5ee3cc72','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','approved','Duyệt hồ sơ','2026-12-11 22:30:12');
INSERT INTO "seller_application_reviews" ("id","application_id","reviewer_user_id","action","review_note","created_at") VALUES('37eb4c8f-a300-4f28-b029-457fb1e5d669','922476c9-9405-4688-9fd6-9d89acb48ac2','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','submitted',NULL,'2026-12-13 08:07:59');
INSERT INTO "seller_application_reviews" ("id","application_id","reviewer_user_id","action","review_note","created_at") VALUES('5e682bc1-9135-4d5a-9141-381aebe407a6','922476c9-9405-4688-9fd6-9d89acb48ac2','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','approved','duyệt hồ sơ','2026-12-13 08:09:02');
CREATE TABLE shop_status_history (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL,
    old_status TEXT,
    new_status TEXT NOT NULL,
    changed_by TEXT NOT NULL,
    reason TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (shop_id)
        REFERENCES shops(id),

    FOREIGN KEY (changed_by)
        REFERENCES users(id)
);
INSERT INTO "shop_status_history" ("id","shop_id","old_status","new_status","changed_by","reason","created_at") VALUES('3774770b-de3c-4d22-8654-07a71540fc67','fcbdfc63-428f-4722-aaf9-a4b0c73db0da',NULL,'active','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','Người bán hoàn tất thông tin gian hàng sau khi hồ sơ được duyệt','2026-12-09 01:53:06');
INSERT INTO "shop_status_history" ("id","shop_id","old_status","new_status","changed_by","reason","created_at") VALUES('574180bf-0383-4e17-8576-231932f0f76d','facb511a-b496-43f0-b8ab-1de0f876fe78',NULL,'active','eef6a084-4cd5-4670-b2b9-9ac79728d509','Người bán hoàn tất thông tin gian hàng sau khi hồ sơ được duyệt','2026-12-12 10:08:33');
INSERT INTO "shop_status_history" ("id","shop_id","old_status","new_status","changed_by","reason","created_at") VALUES('518c492d-635e-48e5-987a-9e67c7f51847','66f2c356-0cb9-4074-a377-3f566b17458a',NULL,'active','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','Người bán hoàn tất thông tin gian hàng sau khi hồ sơ được duyệt','2026-12-13 08:10:55');
CREATE TABLE shop_addresses (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL,
    address_type TEXT NOT NULL
        CHECK (address_type IN (
            'warehouse',
            'pickup',
            'return',
            'business'
        )),
    recipient_name TEXT NOT NULL,
    recipient_phone TEXT NOT NULL,
    province TEXT NOT NULL,
    district TEXT,
    ward TEXT,
    street_address TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0
        CHECK (is_default IN (0, 1)),
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'inactive')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (shop_id)
        REFERENCES shops(id)
        ON DELETE CASCADE
);
INSERT INTO "shop_addresses" ("id","shop_id","address_type","recipient_name","recipient_phone","province","district","ward","street_address","is_default","status","created_at","updated_at") VALUES('218cd7d8-c8e4-4768-ba47-107f8ab1bbc2','fcbdfc63-428f-4722-aaf9-a4b0c73db0da','business','Văn Dĩnh Trần','096 1256384','Hưng Yên',NULL,'Thái Ninh','Thôn Tân Hưng',1,'active','2026-12-09 01:53:06','2026-12-09 01:53:06');
INSERT INTO "shop_addresses" ("id","shop_id","address_type","recipient_name","recipient_phone","province","district","ward","street_address","is_default","status","created_at","updated_at") VALUES('8ca844cb-db82-48ab-8a37-ce8a7a7f89aa','facb511a-b496-43f0-b8ab-1de0f876fe78','business','Trần Văn Dĩnh','0961256384','Hưng Yên',NULL,'Thái Ninh','Thôn  Tân Hưng, Thái Ninh, Hưng Yên',1,'active','2026-12-12 10:08:33','2026-12-12 10:08:33');
INSERT INTO "shop_addresses" ("id","shop_id","address_type","recipient_name","recipient_phone","province","district","ward","street_address","is_default","status","created_at","updated_at") VALUES('2d432525-b35c-491f-bc4b-dc889c26c233','66f2c356-0cb9-4074-a377-3f566b17458a','business','Tạ Thị Thùy','0383004261','Hưng Yên',NULL,'Thái Ninh','Thôn  Tân Hưng, Thái Ninh, Hưng Yên',1,'active','2026-12-13 08:10:55','2026-12-13 08:10:55');
CREATE TABLE seller_legal_documents (
    id TEXT PRIMARY KEY,
    application_id TEXT NOT NULL,
    document_type TEXT NOT NULL
        CHECK (document_type IN (
            'identity_document',
            'business_registration',
            'tax_document',
            'other'
        )),
    document_name TEXT NOT NULL,
    storage_key TEXT NOT NULL,
    verification_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (verification_status IN (
            'pending',
            'verified',
            'rejected'
        )),
    verified_by TEXT,
    verified_at TEXT,
    rejection_reason TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (application_id)
        REFERENCES seller_applications(id),

    FOREIGN KEY (verified_by)
        REFERENCES users(id)
);
CREATE TABLE shop_staff (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    staff_role TEXT NOT NULL DEFAULT 'staff'
        CHECK (staff_role IN (
            'manager',
            'staff',
            'order_manager',
            'product_manager'
        )),
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('pending', 'active', 'revoked')),
    invited_by TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (shop_id)
        REFERENCES shops(id)
        ON DELETE CASCADE,

    FOREIGN KEY (user_id)
        REFERENCES users(id),

    FOREIGN KEY (invited_by)
        REFERENCES users(id),

    UNIQUE(shop_id, user_id)
);
CREATE TABLE product_categories (
    id TEXT PRIMARY KEY,
    parent_id TEXT,
    category_name TEXT NOT NULL,
    category_slug TEXT NOT NULL UNIQUE,
    description TEXT,
    image_url TEXT,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (parent_id)
        REFERENCES product_categories(id)
        ON DELETE RESTRICT
);
INSERT INTO "product_categories" ("id","parent_id","category_name","category_slug","description","image_url","display_order","is_active","created_at","updated_at") VALUES('cat-electronics',NULL,'Điện tử và công nghệ','dien-tu-cong-nghe','Điện thoại, máy tính và thiết bị công nghệ',NULL,1,1,'2026-11-28 20:00:38','2026-11-28 20:00:38');
INSERT INTO "product_categories" ("id","parent_id","category_name","category_slug","description","image_url","display_order","is_active","created_at","updated_at") VALUES('cat-fashion',NULL,'Thời trang','thoi-trang','Quần áo, giày dép và phụ kiện',NULL,2,1,'2026-11-28 20:00:38','2026-11-28 20:00:38');
INSERT INTO "product_categories" ("id","parent_id","category_name","category_slug","description","image_url","display_order","is_active","created_at","updated_at") VALUES('cat-home',NULL,'Nhà cửa và đời sống','nha-cua-doi-song','Đồ dùng gia đình và trang trí',NULL,3,1,'2026-11-28 20:00:38','2026-11-28 20:00:38');
INSERT INTO "product_categories" ("id","parent_id","category_name","category_slug","description","image_url","display_order","is_active","created_at","updated_at") VALUES('cat-food',NULL,'Thực phẩm và đặc sản','thuc-pham-dac-san','Thực phẩm và đặc sản vùng miền hợp pháp',NULL,4,1,'2026-11-28 20:00:38','2026-11-28 20:00:38');
INSERT INTO "product_categories" ("id","parent_id","category_name","category_slug","description","image_url","display_order","is_active","created_at","updated_at") VALUES('cat-health',NULL,'Sức khỏe và chăm sóc cá nhân','suc-khoe-cham-soc-ca-nhan','Sản phẩm chăm sóc cá nhân phù hợp quy định',NULL,5,1,'2026-11-28 20:00:38','2026-11-28 20:00:38');
INSERT INTO "product_categories" ("id","parent_id","category_name","category_slug","description","image_url","display_order","is_active","created_at","updated_at") VALUES('cat-beauty',NULL,'Làm đẹp','lam-dep','Mỹ phẩm và sản phẩm làm đẹp hợp pháp',NULL,6,1,'2026-11-28 20:00:38','2026-11-28 20:00:38');
INSERT INTO "product_categories" ("id","parent_id","category_name","category_slug","description","image_url","display_order","is_active","created_at","updated_at") VALUES('cat-sports',NULL,'Thể thao và du lịch','the-thao-du-lich','Dụng cụ thể thao và đồ du lịch',NULL,7,1,'2026-11-28 20:00:38','2026-11-28 20:00:38');
INSERT INTO "product_categories" ("id","parent_id","category_name","category_slug","description","image_url","display_order","is_active","created_at","updated_at") VALUES('cat-other',NULL,'Sản phẩm khác','san-pham-khac','Các sản phẩm hợp pháp thuộc nhóm khác',NULL,8,1,'2026-11-28 20:00:38','2026-11-28 20:00:38');
CREATE TABLE products (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL,
    category_id TEXT,

    product_name TEXT NOT NULL,
    product_slug TEXT NOT NULL,
    sku TEXT,
    short_description TEXT,
    description TEXT,

    brand TEXT,
    origin_country TEXT,

    price_vnd INTEGER NOT NULL
        CHECK (price_vnd >= 0),

    compare_at_price_vnd INTEGER
        CHECK (
            compare_at_price_vnd IS NULL
            OR compare_at_price_vnd >= 0
        ),

    currency TEXT NOT NULL DEFAULT 'VND'
        CHECK (currency = 'VND'),

    weight_gram INTEGER
        CHECK (weight_gram IS NULL OR weight_gram >= 0),

    length_mm INTEGER
        CHECK (length_mm IS NULL OR length_mm >= 0),

    width_mm INTEGER
        CHECK (width_mm IS NULL OR width_mm >= 0),

    height_mm INTEGER
        CHECK (height_mm IS NULL OR height_mm >= 0),

    product_status TEXT NOT NULL DEFAULT 'draft'
        CHECK (
            product_status IN (
                'draft',
                'pending_review',
                'approved',
                'rejected',
                'inactive',
                'out_of_stock',
                'archived'
            )
        ),

    moderation_note TEXT,
    moderated_by TEXT,
    moderated_at TEXT,

    is_featured INTEGER NOT NULL DEFAULT 0
        CHECK (is_featured IN (0, 1)),

    allow_preorder INTEGER NOT NULL DEFAULT 0
        CHECK (allow_preorder IN (0, 1)),

    seo_title TEXT,
    seo_description TEXT,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    published_at TEXT, pi_pricing_mode TEXT NOT NULL DEFAULT 'market_reference'
    CHECK (
        pi_pricing_mode IN (
            'market_reference',
            'seller_fixed',
            'both'
        )
    ), seller_fixed_price_pi TEXT
    CHECK (
        seller_fixed_price_pi IS NULL
        OR length(trim(seller_fixed_price_pi)) BETWEEN 1 AND 40
    ),

    FOREIGN KEY (shop_id)
        REFERENCES shops(id)
        ON DELETE RESTRICT,

    FOREIGN KEY (category_id)
        REFERENCES product_categories(id)
        ON DELETE SET NULL,

    FOREIGN KEY (moderated_by)
        REFERENCES users(id)
        ON DELETE SET NULL,

    UNIQUE (shop_id, product_slug)
);
INSERT INTO "products" ("id","shop_id","category_id","product_name","product_slug","sku","short_description","description","brand","origin_country","price_vnd","compare_at_price_vnd","currency","weight_gram","length_mm","width_mm","height_mm","product_status","moderation_note","moderated_by","moderated_at","is_featured","allow_preorder","seo_title","seo_description","created_at","updated_at","published_at","pi_pricing_mode","seller_fixed_price_pi") VALUES('124e9e3c-822d-4983-b680-9b9449119df7','fcbdfc63-428f-4722-aaf9-a4b0c73db0da',NULL,'nhân  lạc   đỏ','nhan-lac-do-124e9e3c',NULL,'sản phẩm phục vụ bữa ăn gia',NULL,NULL,NULL,90000,NULL,'VND',NULL,NULL,NULL,NULL,'pending_review',NULL,NULL,NULL,0,0,NULL,NULL,'2026-12-09 01:55:32','2026-12-10 00:32:24',NULL,'market_reference',NULL);
INSERT INTO "products" ("id","shop_id","category_id","product_name","product_slug","sku","short_description","description","brand","origin_country","price_vnd","compare_at_price_vnd","currency","weight_gram","length_mm","width_mm","height_mm","product_status","moderation_note","moderated_by","moderated_at","is_featured","allow_preorder","seo_title","seo_description","created_at","updated_at","published_at","pi_pricing_mode","seller_fixed_price_pi") VALUES('dec73259-8a6d-4a94-8dc3-39792aeb3524','facb511a-b496-43f0-b8ab-1de0f876fe78',NULL,'Nhân Lạc Đỏ','nhan-lac-do-dec73259',NULL,replace('NHÂN LẠC ĐỎ HÒA AN – HƯƠNG VỊ ĐẶC SẢN QUÊ HƯƠNG VÙNG BIỂN\n\n**Nguồn gốc:** Xã Hòa An, huyện Thái Thụy, tỉnh Thái Bình (nay thuộc khu vực Thái Ninh, tỉnh Hưng Yên).\n\nNhân lạc đỏ Hòa An là sản phẩm nông nghiệp mang đậm hương vị quê hương vùng ven biển Thái Bình xưa. Cây lạc được trồng trên vùng đất cát ven biển với đặc điểm thổ nhưỡng riêng biệt: đất tơi xốp, thoát nước tốt, giàu khoáng chất tự nhiên và chịu ảnh hưởng của điều kiện khí hậu miền biển.\n\nChính điều kiện đất đai và khí hậu đặc trưng đã tạo nên nét riêng cho hạt lạc nơi đây. Lạc có lớp vỏ lụa màu đỏ đặc trưng, nhân chắc, vị bùi, béo tự nhiên và hương thơm hấp dẫn khi rang hoặc chế biến.\n\n**Đặc điểm nổi bật:**\n- Hạt lạc có lớp vỏ lụa màu đỏ tự nhiên.\n- Nhân chắc, vị bùi béo, thơm ngon.\n- Là nguyên liệu phù hợp để rang, luộc, làm muối lạc, dầu lạc và chế biến nhiều món ăn truyền thống.\n- Mang hương vị đặc trưng của vùng đất cát ven biển Hòa An.\n\n**Giá trị quê hương:**\n\nKhông chỉ là một loại nông sản quen thuộc, nhân lạc đỏ Hòa An còn gắn liền với hình ảnh đồng đất, người nông dân và truyền thống canh tác của vùng quê ven biển Thái Thụy. Mỗi hạt lạc là một phần hương vị quê nhà, kết tinh từ đất đai, nắng gió và công sức lao động của người nông dân.\n\n**Nhân lạc đỏ Hòa An – Đặc sản quê biển, thơm bùi hương vị truyền thống!**\n\nỦng hộ nông sản quê hương cũng chính là góp phần gìn giữ và phát triển những giá trị nông nghiệp truyền thống của địa phương.\n:::','\n',char(10)),NULL,NULL,NULL,90000,NULL,'VND',NULL,NULL,NULL,NULL,'approved','Duyệt sản phẩm','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2026-12-13 09:46:01',0,0,NULL,NULL,'2026-12-12 10:09:57','2026-12-13 09:46:01','2026-12-13 09:46:01','market_reference',NULL);
INSERT INTO "products" ("id","shop_id","category_id","product_name","product_slug","sku","short_description","description","brand","origin_country","price_vnd","compare_at_price_vnd","currency","weight_gram","length_mm","width_mm","height_mm","product_status","moderation_note","moderated_by","moderated_at","is_featured","allow_preorder","seo_title","seo_description","created_at","updated_at","published_at","pi_pricing_mode","seller_fixed_price_pi") VALUES('e4746c40-915e-4d61-8467-9e890c388ff9','66f2c356-0cb9-4074-a377-3f566b17458a',NULL,'Nhân  Lạc Đỏ','nhan-lac-do-e4746c40',NULL,replace('Nhân lạc đỏ Hòa An – Đặc sản quê hương vùng biển\n\nNhân lạc đỏ Hòa An được tuyển chọn từ những hạt lạc trồng tại xã Hòa An, huyện Thái Thụy, tỉnh Thái Bình (nay thuộc khu vực Thái Ninh, tỉnh Hưng Yên). Nhờ điều kiện thổ nhưỡng đất cát ven biển tơi xốp, giàu khoáng chất tự nhiên và khí hậu đặc trưng vùng biển, cây lạc sinh trưởng tốt, tạo nên những hạt lạc có lớp vỏ lụa màu đỏ tự nhiên, nhân chắc, béo bùi và thơm ngon. Sản phẩm được sơ chế, lựa chọn cẩn thận, phù hợp để rang, luộc, làm muối lạc, dầu lạc hoặc chế biến nhiều món ăn truyền thống. Không chỉ là nông sản sạch mang hương vị quê nhà, nhân lạc đỏ Hòa An còn chứa đựng tình cảm, công sức lao động của người nông dân vùng biển. Mỗi hạt lạc là một phần hương vị quê hương gửi đến khách hàng.','\n',char(10)),NULL,NULL,NULL,100000,NULL,'VND',NULL,NULL,NULL,NULL,'approved','duyệt sản phẩm','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2026-12-13 10:25:34',0,0,NULL,NULL,'2026-12-13 08:13:06','2026-12-13 10:25:34','2026-12-13 10:25:34','market_reference',NULL);
INSERT INTO "products" ("id","shop_id","category_id","product_name","product_slug","sku","short_description","description","brand","origin_country","price_vnd","compare_at_price_vnd","currency","weight_gram","length_mm","width_mm","height_mm","product_status","moderation_note","moderated_by","moderated_at","is_featured","allow_preorder","seo_title","seo_description","created_at","updated_at","published_at","pi_pricing_mode","seller_fixed_price_pi") VALUES('39f5d895-b9db-432a-8e85-2cd2a31886d2','66f2c356-0cb9-4074-a377-3f566b17458a',NULL,'NHÂN LẠC ĐỎ','nhan-lac-do-39f5d895',NULL,'Nhân lạc đỏ Hòa An – Đặc sản quê hương vùng biển Nhân lạc đỏ Hòa An được tuyển chọn từ những hạt lạc trồng tại xã Hòa An, huyện Thái Thụy, tỉnh Thái Bình (nay thuộc khu vực Thái Ninh, tỉnh Hưng Yên). Nhờ điều kiện thổ nhưỡng đất cát ven biển tơi xốp, giàu khoáng chất tự nhiên và khí hậu đặc trưng vùng biển, cây lạc sinh trưởng tốt, tạo nên những hạt lạc có lớp vỏ lụa màu đỏ tự nhiên, nhân chắc, béo bùi và thơm ngon. Sản phẩm được sơ chế, lựa chọn cẩn thận, phù hợp để rang, luộc, làm muối lạc, dầu lạc hoặc chế biến nhiều món ăn truyền thống. Không chỉ là nông sản sạch mang hương vị quê nhà, nhân lạc đỏ Hòa An còn chứa đựng tình cảm, công sức lao động của người nông dân vùng biển. Mỗi hạt lạc là một phần hương vị quê hương gửi đến khách hàng.',NULL,NULL,NULL,90000,NULL,'VND',NULL,NULL,NULL,NULL,'approved','DUYỆT SẢN PHẨM','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2026-12-13 10:28:17',0,0,NULL,NULL,'2026-12-13 10:27:04','2026-12-13 10:28:17','2026-12-13 10:28:17','market_reference',NULL);
CREATE TABLE product_images (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,

    image_url TEXT NOT NULL,
    thumbnail_url TEXT,
    alt_text TEXT,

    display_order INTEGER NOT NULL DEFAULT 0,
    is_primary INTEGER NOT NULL DEFAULT 0
        CHECK (is_primary IN (0, 1)),

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE CASCADE
);
INSERT INTO "product_images" ("id","product_id","image_url","thumbnail_url","alt_text","display_order","is_primary","created_at") VALUES('25f19635-996a-4be7-958d-41c156c0e26b','124e9e3c-822d-4983-b680-9b9449119df7','r2://products/fcbdfc63-428f-4722-aaf9-a4b0c73db0da/124e9e3c-822d-4983-b680-9b9449119df7/25f19635-996a-4be7-958d-41c156c0e26b.jpg',NULL,NULL,0,1,'2026-12-10 00:32:17');
INSERT INTO "product_images" ("id","product_id","image_url","thumbnail_url","alt_text","display_order","is_primary","created_at") VALUES('883627bf-ee27-4368-9a99-f4fc44e6e18b','dec73259-8a6d-4a94-8dc3-39792aeb3524','r2://products/facb511a-b496-43f0-b8ab-1de0f876fe78/dec73259-8a6d-4a94-8dc3-39792aeb3524/883627bf-ee27-4368-9a99-f4fc44e6e18b.jpg',NULL,NULL,0,1,'2026-12-12 10:12:51');
INSERT INTO "product_images" ("id","product_id","image_url","thumbnail_url","alt_text","display_order","is_primary","created_at") VALUES('7d7f8634-c221-403d-a130-ccd1daeaa2fa','e4746c40-915e-4d61-8467-9e890c388ff9','r2://products/66f2c356-0cb9-4074-a377-3f566b17458a/e4746c40-915e-4d61-8467-9e890c388ff9/7d7f8634-c221-403d-a130-ccd1daeaa2fa.jpg',NULL,NULL,0,1,'2026-12-13 08:15:33');
INSERT INTO "product_images" ("id","product_id","image_url","thumbnail_url","alt_text","display_order","is_primary","created_at") VALUES('14d81ee5-50ca-4db1-944f-cd2ea3fa2aca','39f5d895-b9db-432a-8e85-2cd2a31886d2','r2://products/66f2c356-0cb9-4074-a377-3f566b17458a/39f5d895-b9db-432a-8e85-2cd2a31886d2/14d81ee5-50ca-4db1-944f-cd2ea3fa2aca.jpg',NULL,NULL,0,1,'2026-12-13 10:27:17');
CREATE TABLE product_variants (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,

    variant_name TEXT NOT NULL,
    sku TEXT,

    option_values TEXT,

    price_vnd INTEGER
        CHECK (price_vnd IS NULL OR price_vnd >= 0),

    compare_at_price_vnd INTEGER
        CHECK (
            compare_at_price_vnd IS NULL
            OR compare_at_price_vnd >= 0
        ),

    weight_gram INTEGER
        CHECK (weight_gram IS NULL OR weight_gram >= 0),

    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE CASCADE
);
CREATE TABLE product_inventory (
    id TEXT PRIMARY KEY,

    product_id TEXT NOT NULL,
    variant_id TEXT,

    quantity_available INTEGER NOT NULL DEFAULT 0
        CHECK (quantity_available >= 0),

    quantity_reserved INTEGER NOT NULL DEFAULT 0
        CHECK (quantity_reserved >= 0),

    quantity_sold INTEGER NOT NULL DEFAULT 0
        CHECK (quantity_sold >= 0),

    low_stock_threshold INTEGER NOT NULL DEFAULT 5
        CHECK (low_stock_threshold >= 0),

    warehouse_name TEXT,
    warehouse_location TEXT,

    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE CASCADE,

    FOREIGN KEY (variant_id)
        REFERENCES product_variants(id)
        ON DELETE CASCADE,

    CHECK (quantity_reserved <= quantity_available)
);
INSERT INTO "product_inventory" ("id","product_id","variant_id","quantity_available","quantity_reserved","quantity_sold","low_stock_threshold","warehouse_name","warehouse_location","updated_at") VALUES('268e321e-b71b-4fe6-9979-3abae74df3bc','124e9e3c-822d-4983-b680-9b9449119df7',NULL,0,0,0,5,NULL,NULL,'2026-12-09 01:55:32');
INSERT INTO "product_inventory" ("id","product_id","variant_id","quantity_available","quantity_reserved","quantity_sold","low_stock_threshold","warehouse_name","warehouse_location","updated_at") VALUES('8f1b7449-2b29-46b5-ab50-07155e109624','dec73259-8a6d-4a94-8dc3-39792aeb3524',NULL,0,0,0,5,NULL,NULL,'2026-12-12 10:09:57');
INSERT INTO "product_inventory" ("id","product_id","variant_id","quantity_available","quantity_reserved","quantity_sold","low_stock_threshold","warehouse_name","warehouse_location","updated_at") VALUES('2a0d2b07-4fbe-452d-889b-b01ceee0dd61','e4746c40-915e-4d61-8467-9e890c388ff9',NULL,0,0,0,5,NULL,NULL,'2026-12-13 08:13:06');
INSERT INTO "product_inventory" ("id","product_id","variant_id","quantity_available","quantity_reserved","quantity_sold","low_stock_threshold","warehouse_name","warehouse_location","updated_at") VALUES('13528689-d914-4cc2-96d5-a66703e2575d','39f5d895-b9db-432a-8e85-2cd2a31886d2',NULL,0,0,0,5,NULL,NULL,'2026-12-13 10:27:04');
CREATE TABLE inventory_movements (
    id TEXT PRIMARY KEY,

    inventory_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    variant_id TEXT,

    movement_type TEXT NOT NULL
        CHECK (
            movement_type IN (
                'stock_in',
                'stock_out',
                'sale',
                'return',
                'reservation',
                'release_reservation',
                'adjustment',
                'damage',
                'transfer'
            )
        ),

    quantity INTEGER NOT NULL
        CHECK (quantity > 0),

    quantity_before INTEGER NOT NULL
        CHECK (quantity_before >= 0),

    quantity_after INTEGER NOT NULL
        CHECK (quantity_after >= 0),

    reference_type TEXT,
    reference_id TEXT,

    note TEXT,

    created_by TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (inventory_id)
        REFERENCES product_inventory(id)
        ON DELETE RESTRICT,

    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT,

    FOREIGN KEY (variant_id)
        REFERENCES product_variants(id)
        ON DELETE SET NULL,

    FOREIGN KEY (created_by)
        REFERENCES users(id)
        ON DELETE SET NULL
);
CREATE TABLE product_price_history (
    id TEXT PRIMARY KEY,

    product_id TEXT NOT NULL,

    old_price_vnd INTEGER,
    new_price_vnd INTEGER NOT NULL
        CHECK (new_price_vnd >= 0),

    changed_by TEXT,
    change_reason TEXT,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT,

    FOREIGN KEY (changed_by)
        REFERENCES users(id)
        ON DELETE SET NULL
);
INSERT INTO "product_price_history" ("id","product_id","old_price_vnd","new_price_vnd","changed_by","change_reason","created_at") VALUES('9174023a-8d4e-4075-b87e-919f3b5ae7f2','124e9e3c-822d-4983-b680-9b9449119df7',NULL,90000,'4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','Giá khởi tạo sản phẩm nháp.','2026-12-09 01:55:32');
INSERT INTO "product_price_history" ("id","product_id","old_price_vnd","new_price_vnd","changed_by","change_reason","created_at") VALUES('e31da2dd-8130-4eb0-bed5-151932f65875','dec73259-8a6d-4a94-8dc3-39792aeb3524',NULL,90000,'eef6a084-4cd5-4670-b2b9-9ac79728d509','Giá khởi tạo sản phẩm nháp.','2026-12-12 10:09:57');
INSERT INTO "product_price_history" ("id","product_id","old_price_vnd","new_price_vnd","changed_by","change_reason","created_at") VALUES('11c15e3a-fdf5-4f8c-a696-0eb01e48f89f','e4746c40-915e-4d61-8467-9e890c388ff9',NULL,100000,'f8b3db37-4690-425a-8cea-5d43c3bfeaa9','Giá khởi tạo sản phẩm nháp.','2026-12-13 08:13:06');
INSERT INTO "product_price_history" ("id","product_id","old_price_vnd","new_price_vnd","changed_by","change_reason","created_at") VALUES('4ac58d36-03f1-4eae-b70b-45f90541ca5d','39f5d895-b9db-432a-8e85-2cd2a31886d2',NULL,90000,'f8b3db37-4690-425a-8cea-5d43c3bfeaa9','Giá khởi tạo sản phẩm nháp.','2026-12-13 10:27:04');
CREATE TABLE product_ai_assistance (
    id TEXT PRIMARY KEY,

    product_id TEXT NOT NULL,
    requested_by TEXT,

    input_image_url TEXT,
    suggested_name TEXT,
    suggested_description TEXT,
    suggested_category_id TEXT,
    suggested_brand TEXT,
    suggested_origin TEXT,

    ai_provider TEXT,
    ai_model TEXT,

    result_status TEXT NOT NULL DEFAULT 'suggested'
        CHECK (
            result_status IN (
                'suggested',
                'accepted',
                'rejected',
                'failed'
            )
        ),

    seller_confirmed INTEGER NOT NULL DEFAULT 0
        CHECK (seller_confirmed IN (0, 1)),

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE CASCADE,

    FOREIGN KEY (requested_by)
        REFERENCES users(id)
        ON DELETE SET NULL,

    FOREIGN KEY (suggested_category_id)
        REFERENCES product_categories(id)
        ON DELETE SET NULL
);
CREATE TABLE product_moderation_logs (
    id TEXT PRIMARY KEY,

    product_id TEXT NOT NULL,
    moderator_user_id TEXT,

    previous_status TEXT,
    new_status TEXT NOT NULL,

    moderation_note TEXT,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE CASCADE,

    FOREIGN KEY (moderator_user_id)
        REFERENCES users(id)
        ON DELETE SET NULL
);
INSERT INTO "product_moderation_logs" ("id","product_id","moderator_user_id","previous_status","new_status","moderation_note","created_at") VALUES('product-review:d81bcfeb3f588e02ceac35f9fb62fe08','dec73259-8a6d-4a94-8dc3-39792aeb3524','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','pending_review','approved','Duyệt sản phẩm','2026-12-13 09:46:01');
INSERT INTO "product_moderation_logs" ("id","product_id","moderator_user_id","previous_status","new_status","moderation_note","created_at") VALUES('product-review:f116b958928135f68d9ecdac434f15c5','e4746c40-915e-4d61-8467-9e890c388ff9','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','pending_review','approved','duyệt sản phẩm','2026-12-13 10:25:34');
INSERT INTO "product_moderation_logs" ("id","product_id","moderator_user_id","previous_status","new_status","moderation_note","created_at") VALUES('product-review:a82eed2e0127bcb6596587c90b8a9807','39f5d895-b9db-432a-8e85-2cd2a31886d2','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','pending_review','approved','DUYỆT SẢN PHẨM','2026-12-13 10:28:17');
CREATE TABLE IF NOT EXISTS "d1_migrations"(
		id         INTEGER PRIMARY KEY AUTOINCREMENT,
		name       TEXT UNIQUE,
		applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);
INSERT INTO "d1_migrations" ("id","name","applied_at") VALUES(1,'0001_accounts_and_roles.sql','2026-12-07 05:07:51');
INSERT INTO "d1_migrations" ("id","name","applied_at") VALUES(2,'0002_sellers_and_shops.sql','2026-12-07 05:07:51');
INSERT INTO "d1_migrations" ("id","name","applied_at") VALUES(3,'0003_catalog_products_inventory.sql','2026-12-07 05:07:52');
INSERT INTO "d1_migrations" ("id","name","applied_at") VALUES(4,'0004_admin_governance.sql','2026-12-07 05:07:52');
INSERT INTO "d1_migrations" ("id","name","applied_at") VALUES(5,'0005_seller_application_pending_unique.sql','2026-12-07 05:07:53');
INSERT INTO "d1_migrations" ("id","name","applied_at") VALUES(6,'0006_shopping_cart_items.sql','2026-12-07 05:07:53');
INSERT INTO "d1_migrations" ("id","name","applied_at") VALUES(7,'0007_catalog_demo_products.sql','2026-12-07 05:07:54');
INSERT INTO "d1_migrations" ("id","name","applied_at") VALUES(8,'0008_global_pricing_settings.sql','2026-12-07 05:07:55');
INSERT INTO "d1_migrations" ("id","name","applied_at") VALUES(9,'0009_product_pricing_proposals_and_moderation.sql','2026-12-07 05:07:55');
INSERT INTO "d1_migrations" ("id","name","applied_at") VALUES(10,'0010_cms_content.sql','2026-12-07 05:07:56');
INSERT INTO "d1_migrations" ("id","name","applied_at") VALUES(11,'0011_fireworks_demand_registration.sql','2026-12-07 05:07:56');
INSERT INTO "d1_migrations" ("id","name","applied_at") VALUES(12,'0012_support_policy_gate.sql','2026-12-07 05:07:57');
INSERT INTO "d1_migrations" ("id","name","applied_at") VALUES(13,'0013_support_case_intake.sql','2026-12-07 08:03:47');
INSERT INTO "d1_migrations" ("id","name","applied_at") VALUES(14,'0014_buyer_profiles_and_addresses.sql','2026-12-08 04:07:47');
INSERT INTO "d1_migrations" ("id","name","applied_at") VALUES(15,'0015_ai_usage_tracking.sql','2026-12-08 04:07:49');
INSERT INTO "d1_migrations" ("id","name","applied_at") VALUES(16,'0016_admin_step_up_sessions.sql','2026-12-08 04:07:50');
INSERT INTO "d1_migrations" ("id","name","applied_at") VALUES(17,'0017_ai_conversations.sql','2026-12-10 04:01:38');
CREATE TABLE permission_catalog (
    permission_code TEXT PRIMARY KEY
        CHECK (
            length(permission_code) > 0
            AND permission_code NOT LIKE 'admin:%'
            AND permission_code NOT LIKE '%*%'
        ),
    module_code TEXT NOT NULL,
    description TEXT NOT NULL,
    risk_level TEXT NOT NULL
        CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
    requires_step_up INTEGER NOT NULL
        CHECK (requires_step_up IN (0, 1)),
    audience TEXT NOT NULL
        CHECK (audience IN ('admin', 'super_admin')),
    availability TEXT NOT NULL DEFAULT 'locked'
        CHECK (availability IN ('enabled', 'locked')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('members.read','members','Đọc hồ sơ thành viên','medium',0,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('members.status.manage','members','Thay đổi trạng thái thành viên','high',1,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('seller_applications.read','seller_applications','Đọc hồ sơ đăng ký người bán','high',0,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('seller_applications.review','seller_applications','Xét duyệt hồ sơ người bán','high',1,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('shops.read','shops','Đọc gian hàng','medium',0,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('shops.status.manage','shops','Thay đổi trạng thái gian hàng','high',1,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('products.read','products','Đọc sản phẩm','low',0,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('products.moderate','products','Kiểm duyệt sản phẩm','high',1,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('categories.manage','categories','Quản lý danh mục sản phẩm','high',1,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('inventory.read','inventory','Đọc tồn kho','medium',0,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('inventory.adjust','inventory','Điều chỉnh tồn kho','high',1,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('orders.read','orders','Đọc đơn hàng; scope chưa xác định trong source','high',0,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('orders.manage','orders','Quản lý đơn hàng; scope chưa xác định trong source','critical',1,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('orders.tracking.manage','orders','Quản lý vận chuyển; scope chưa xác định trong source','high',1,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('payments.read','payments','Đọc thanh toán; scope chưa xác định trong source','critical',1,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('payments.verify','payments','Xác minh thanh toán; scope chưa xác định trong source','critical',1,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('reconciliation.manage','finance','Quản lý đối soát; scope chưa xác định trong source','critical',1,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('pricing.read','pricing','Đọc cấu hình tỷ giá','medium',0,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('pricing.config.manage','pricing','Thay đổi cấu hình tỷ giá','critical',1,'super_admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('fees.config.manage','fees','Quản lý phí; chưa có schema/API','critical',1,'super_admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('payment_destinations.manage','payments','Thay đổi đích nhận tiền; chưa có schema/API','critical',1,'super_admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('content.read','content','Đọc nội dung CMS; chưa có schema/API','medium',0,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('content.publish','content','Xuất bản nội dung; chưa có schema/API','high',1,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('content.manage','content','Quản lý nội dung CMS; chưa có schema/API','high',1,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('support.read','support','Đọc yêu cầu hỗ trợ; chưa có schema/API','high',0,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('support.assign','support','Phân công yêu cầu hỗ trợ; chưa có schema/API','medium',0,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('support.resolve','support','Giải quyết yêu cầu hỗ trợ; chưa có schema/API','high',1,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('reports.read','reports','Đọc báo cáo; chưa có reporting API','medium',0,'admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('admin.grants.read','admin_governance','Đọc quyền Admin','critical',1,'super_admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('admin.grants.manage','admin_governance','Quản lý quyền Admin','critical',1,'super_admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('security.audit.read','security','Đọc nhật ký đặc quyền','critical',1,'super_admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('security.config.manage','security','Thay đổi cấu hình bảo mật','critical',1,'super_admin','locked','2026-12-07 05:07:52','2026-12-07 05:07:52');
INSERT INTO "permission_catalog" ("permission_code","module_code","description","risk_level","requires_step_up","audience","availability","created_at","updated_at") VALUES('ai.admin.use','ai','Sử dụng AI Admin quản trị hệ thống','high',1,'super_admin','enabled','2026-12-07 05:07:52','2026-12-07 05:07:52');
CREATE TABLE permission_scope_types (
    permission_code TEXT NOT NULL,
    scope_type TEXT NOT NULL
        CHECK (
            scope_type IN (
                'global',
                'user',
                'seller_application',
                'shop',
                'product',
                'category'
            )
        ),
    PRIMARY KEY (permission_code, scope_type),
    FOREIGN KEY (permission_code)
        REFERENCES permission_catalog(permission_code)
        ON DELETE RESTRICT
);
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('members.read','global');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('members.read','user');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('members.status.manage','user');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('seller_applications.read','global');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('seller_applications.read','seller_application');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('seller_applications.review','global');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('seller_applications.review','seller_application');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('shops.read','global');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('shops.read','shop');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('shops.status.manage','global');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('shops.status.manage','shop');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('products.read','global');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('products.read','product');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('products.read','shop');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('products.moderate','product');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('products.moderate','shop');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('categories.manage','global');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('inventory.read','product');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('inventory.read','shop');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('inventory.adjust','product');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('inventory.adjust','shop');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('pricing.read','global');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('pricing.config.manage','global');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('fees.config.manage','global');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('payment_destinations.manage','global');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('admin.grants.read','global');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('admin.grants.manage','global');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('security.audit.read','global');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('security.config.manage','global');
INSERT INTO "permission_scope_types" ("permission_code","scope_type") VALUES('ai.admin.use','global');
CREATE TABLE admin_grant_requests (
    id TEXT PRIMARY KEY,
    target_user_id TEXT NOT NULL,
    requested_by_user_id TEXT NOT NULL,
    permission_code TEXT NOT NULL,
    scope_type TEXT NOT NULL,
    scope_id TEXT,
    scope_key TEXT NOT NULL,
    requested_expires_at TEXT NOT NULL,
    reason TEXT NOT NULL CHECK (length(trim(reason)) BETWEEN 10 AND 2000),
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    operation_id TEXT NOT NULL UNIQUE,
    environment_alias TEXT NOT NULL
        CHECK (environment_alias IN ('local', 'staging', 'production')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    decided_by_user_id TEXT,
    decided_at TEXT,
    decision_operation_id TEXT UNIQUE,
    decision_reason TEXT,
    FOREIGN KEY (target_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (requested_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (permission_code, scope_type)
        REFERENCES permission_scope_types(permission_code, scope_type)
        ON DELETE RESTRICT,
    FOREIGN KEY (decided_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    CHECK (
        (scope_type = 'global' AND scope_id IS NULL AND scope_key = '*')
        OR
        (
            scope_type <> 'global'
            AND scope_id IS NOT NULL
            AND length(trim(scope_id)) > 0
            AND scope_id = trim(scope_id)
            AND scope_key = scope_id
        )
    ),
    CHECK (
        (status = 'pending'
            AND decided_by_user_id IS NULL
            AND decided_at IS NULL
            AND decision_operation_id IS NULL
            AND decision_reason IS NULL)
        OR
        (status IN ('approved', 'rejected')
            AND decided_by_user_id IS NOT NULL
            AND decided_at IS NOT NULL
            AND decision_operation_id IS NOT NULL
            AND decision_reason IS NOT NULL)
    ),
    CHECK (julianday(requested_expires_at) IS NOT NULL)
);
CREATE TABLE admin_permission_grants (
    id TEXT PRIMARY KEY,
    target_user_id TEXT NOT NULL,
    permission_code TEXT NOT NULL,
    scope_type TEXT NOT NULL,
    scope_id TEXT,
    scope_key TEXT NOT NULL,
    account_grant_epoch INTEGER NOT NULL CHECK (account_grant_epoch >= 0),
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'revoked', 'expired', 'suspended')),
    granted_by_user_id TEXT NOT NULL,
    granted_at TEXT NOT NULL,
    starts_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    reason TEXT NOT NULL CHECK (length(trim(reason)) BETWEEN 10 AND 2000),
    approval_reason TEXT NOT NULL
        CHECK (length(trim(approval_reason)) BETWEEN 10 AND 2000),
    source_request_id TEXT NOT NULL UNIQUE,
    operation_id TEXT NOT NULL UNIQUE,
    environment_alias TEXT NOT NULL
        CHECK (environment_alias IN ('local', 'staging', 'production')),
    status_changed_by_user_id TEXT,
    status_changed_at TEXT,
    status_reason TEXT,
    status_operation_id TEXT NOT NULL UNIQUE,
    status_environment_alias TEXT
        CHECK (
            status_environment_alias IS NULL
            OR status_environment_alias IN ('local', 'staging', 'production')
        ),
    FOREIGN KEY (target_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (permission_code, scope_type)
        REFERENCES permission_scope_types(permission_code, scope_type)
        ON DELETE RESTRICT,
    FOREIGN KEY (granted_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (source_request_id)
        REFERENCES admin_grant_requests(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (status_changed_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    CHECK (
        (scope_type = 'global' AND scope_id IS NULL AND scope_key = '*')
        OR
        (
            scope_type <> 'global'
            AND scope_id IS NOT NULL
            AND length(trim(scope_id)) > 0
            AND scope_id = trim(scope_id)
            AND scope_key = scope_id
        )
    ),
    CHECK (
        julianday(starts_at) IS NOT NULL
        AND julianday(expires_at) IS NOT NULL
        AND julianday(expires_at) > julianday(starts_at)
    ),
    CHECK (
        (status = 'active'
            AND status_changed_at IS NULL
            AND status_changed_by_user_id IS NULL
            AND status_reason IS NULL
            AND status_environment_alias IS NULL)
        OR
        (status <> 'active'
            AND status_changed_at IS NOT NULL
            AND status_reason IS NOT NULL)
    )
);
CREATE TABLE admin_approval_records (
    id TEXT PRIMARY KEY,
    request_id TEXT NOT NULL UNIQUE,
    approver_user_id TEXT NOT NULL,
    decision TEXT NOT NULL CHECK (decision IN ('approved', 'rejected')),
    reason TEXT NOT NULL CHECK (length(trim(reason)) BETWEEN 10 AND 2000),
    operation_id TEXT NOT NULL UNIQUE,
    new_grant_id TEXT UNIQUE,
    approval_reference TEXT NOT NULL,
    environment_alias TEXT NOT NULL
        CHECK (environment_alias IN ('local', 'staging', 'production')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (request_id)
        REFERENCES admin_grant_requests(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (approver_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (new_grant_id)
        REFERENCES admin_permission_grants(id)
        ON DELETE RESTRICT,
    CHECK (
        (decision = 'approved' AND new_grant_id IS NOT NULL)
        OR
        (decision = 'rejected' AND new_grant_id IS NULL)
    )
);
CREATE TABLE privileged_operation_audit_logs (
    operation_id TEXT PRIMARY KEY,
    actor_user_id TEXT,
    target_user_id TEXT NOT NULL,
    approver_user_id TEXT,
    action_code TEXT NOT NULL,
    permission_code TEXT,
    scope_type TEXT,
    scope_id TEXT,
    scope_key TEXT,
    before_state TEXT,
    after_state TEXT,
    reason TEXT NOT NULL,
    approval_reference TEXT,
    environment_alias TEXT
        CHECK (
            environment_alias IS NULL
            OR environment_alias IN ('local', 'staging', 'production')
        ),
    source TEXT NOT NULL CHECK (source IN ('application', 'database_trigger')),
    outcome TEXT NOT NULL CHECK (outcome IN ('success', 'denied')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (actor_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (target_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (approver_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (permission_code)
        REFERENCES permission_catalog(permission_code)
        ON DELETE RESTRICT,
    CHECK (
        (scope_type IS NULL AND scope_id IS NULL AND scope_key IS NULL)
        OR
        (
            scope_type = 'global'
            AND scope_id IS NULL
            AND scope_key = '*'
        )
        OR
        (
            scope_type IS NOT NULL
            AND scope_type <> 'global'
            AND scope_id IS NOT NULL
            AND length(trim(scope_id)) > 0
            AND scope_id = trim(scope_id)
            AND scope_key = scope_id
        )
    )
);
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:fe99613276aa42b8e8fdc263700c6cf1','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"FIXED","displayMode":"BOTH","enabled":0,"version":0}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":1}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 07:06:34');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-market-refresh:8c659d7f1eb9494fd417490c2af7a5c6','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.market.refresh',NULL,NULL,NULL,NULL,NULL,'{"instrument":"PI-USDT","rate":"0.04971","observedAt":"2026-12-10T07:06:57.066Z","source":"OKX"}','Super Admin làm mới tỷ giá tham chiếu OKX.',NULL,NULL,'database_trigger','success','2026-12-10 07:06:57');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:a36589c8e1502a3e262168c165b55955','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":1}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":2}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 07:07:01');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-market-refresh:59785caf67f37662a28a9d2b08c437ea','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.market.refresh',NULL,NULL,NULL,NULL,NULL,'{"instrument":"PI-USDT","rate":"0.04971","observedAt":"2026-12-10T07:07:11.425Z","source":"OKX"}','Super Admin làm mới tỷ giá tham chiếu OKX.',NULL,NULL,'database_trigger','success','2026-12-10 07:07:12');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-market-refresh:8fa0b16c5e32ab61547dd13ebfccfcbf','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.market.refresh',NULL,NULL,NULL,NULL,NULL,'{"instrument":"PI-USDT","rate":"0.04971","observedAt":"2026-12-10T07:08:28.071Z","source":"OKX"}','Super Admin làm mới tỷ giá tham chiếu OKX.',NULL,NULL,'database_trigger','success','2026-12-10 07:08:29');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:809dc0cf0872f11b2aae66f0026ff473','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":2}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":3}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 07:10:49');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:c0946e771c909a8c075ca3d111aecaad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":3}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":4}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 07:11:30');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:a9cee7d9debec4f9cbabd1c4c91e9428','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":4}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":5}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 07:12:31');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:1af38fdaeecec3525920ceab051aec2b','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":5}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":6}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 07:15:52');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:1017967d9c509fd08e653ad31b282303','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":6}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":7}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 07:43:53');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:a9e8c884955e063508ae84dd5a0e39c1','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":7}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":8}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 07:48:33');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:9c0ebe72b2fce198a670605e08156132','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":8}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":9}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 08:14:38');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:3576e2f5b483e23f2e7b6d2727f9db55','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":9}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":10}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 09:18:37');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:cd648d1dcfc7d9f6ba4efd604290af1b','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":10}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":11}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 09:26:48');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:b902da1c255469f15695fce4adf78893','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":11}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":12}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 09:27:42');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:bc72ec75ba39b3e1b3c33e029245567f','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":12}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":13}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 10:22:23');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:66b2bafba8360b21ef353a7f9098dcdd','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":13}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":14}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 11:46:34');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:1931e0db437e1885ce08aa89a60f87ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":14}','{"mode":"FIXED","displayMode":"BOTH","enabled":0,"version":15}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 11:52:00');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:7f12c9b1e3fae9668e7bddb7783cc62e','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"FIXED","displayMode":"BOTH","enabled":0,"version":15}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":16}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 15:44:44');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:f2cb25df3dc836d8cbc355755ef628d4','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":16}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":17}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 15:46:51');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:106e5e9d95501558411b3be7933c9688','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":17}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":18}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 16:05:31');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:de90cde1f1631dba168204ad74cedad4','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":18}','{"mode":"FIXED","displayMode":"PI","enabled":0,"version":19}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 16:09:17');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:ed7540c3fb25de7ee458444585d03de8','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"FIXED","displayMode":"PI","enabled":0,"version":19}','{"mode":"OKX_REFERENCE","displayMode":"PI","enabled":0,"version":20}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 16:13:19');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:e319adced6fccc30ffd66c45f6cf3b2a','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"PI","enabled":0,"version":20}','{"mode":"OKX_REFERENCE","displayMode":"PI","enabled":0,"version":21}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-10 23:54:30');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:27fb5288cd3f467ed2d220d6ba65c063','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"PI","enabled":0,"version":21}','{"mode":"FIXED","displayMode":"BOTH","enabled":0,"version":22}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-11 03:10:49');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:637bde14fbb8d130a7c431d886fdb392','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"FIXED","displayMode":"BOTH","enabled":0,"version":22}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":23}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-11 03:11:21');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:d6ecaf363c4924364eb78c8559cb5aa5','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":23}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":24}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-11 03:11:50');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:29c32bcb2144811b643d34928cfeb9f0','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":24}','{"mode":"FIXED","displayMode":"BOTH","enabled":0,"version":25}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-11 03:14:22');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:97b342d040d8ba428c588a495550954a','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"FIXED","displayMode":"BOTH","enabled":0,"version":25}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":26}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-12 12:33:26');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:4795dfee2d9a0d4dbd0fdeaaa5f1d279','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":26}','{"mode":"FIXED","displayMode":"BOTH","enabled":0,"version":27}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-12 12:33:42');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:601109312f1b3a525539e99bd820dda1','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"FIXED","displayMode":"BOTH","enabled":0,"version":27}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":28}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-12 12:34:22');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-market-refresh:84b8f35c6ac68434d020f4facdb445b8','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.market.refresh',NULL,NULL,NULL,NULL,NULL,'{"instrument":"PI-USDT","rate":"0.05343","observedAt":"2026-12-12T12:35:08.070Z","source":"OKX"}','Super Admin làm mới tỷ giá tham chiếu OKX.',NULL,NULL,'database_trigger','success','2026-12-12 12:35:08');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:1ee3de263fc68e3b6a86b8c5f3f0ad08','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":28}','{"mode":"OKX_REFERENCE","displayMode":"PI","enabled":0,"version":29}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-12 12:35:12');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('catalog-demo-update:8e544fb47277ddfec2a3f3282e349c4c','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'catalog.demo.update',NULL,NULL,NULL,NULL,'{"id":"demo-reusable-tote","productName":"Túi vải tái sử dụng","categoryName":"Thời trang","isActive":1}','{"id":"demo-reusable-tote","productName":"Túi vải tái sử dụng","categoryName":"Thời trang","isActive":1}','Super Admin cập nhật thẻ sản phẩm minh họa.',NULL,NULL,'database_trigger','success','2026-12-13 07:51:09');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('catalog-demo-delete:8fe2ee52bc7ca7dfef9e10d519623f15','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'catalog.demo.delete',NULL,NULL,NULL,NULL,'{"id":"demo-reusable-tote","productName":"Túi vải tái sử dụng","categoryName":"Thời trang","isActive":1}',NULL,'Super Admin xóa thẻ sản phẩm minh họa.',NULL,NULL,'database_trigger','success','2026-12-13 07:51:09');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('catalog-demo-update:e7f87f5860a8a1261c690caf86394583','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'catalog.demo.update',NULL,NULL,NULL,NULL,'{"id":"demo-water-bottle","productName":"Bình nước cá nhân","categoryName":"Nhà cửa và đời sống","isActive":1}','{"id":"demo-water-bottle","productName":"Bình nước cá nhân","categoryName":"Nhà cửa và đời sống","isActive":0}','Super Admin cập nhật thẻ sản phẩm minh họa.',NULL,NULL,'database_trigger','success','2026-12-13 07:51:19');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('catalog-demo-update:b8789a8eaa0710abcf8ec0d9613fd059','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'catalog.demo.update',NULL,NULL,NULL,NULL,'{"id":"demo-notebook","productName":"Sổ tay ghi chép","categoryName":"Sản phẩm khác","isActive":1}','{"id":"demo-notebook","productName":"Sổ tay ghi chép","categoryName":"Sản phẩm khác","isActive":1}','Super Admin cập nhật thẻ sản phẩm minh họa.',NULL,NULL,'database_trigger','success','2026-12-13 07:51:29');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('catalog-demo-delete:4b79d378f7545fb5f92f0ac13191292b','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'catalog.demo.delete',NULL,NULL,NULL,NULL,'{"id":"demo-notebook","productName":"Sổ tay ghi chép","categoryName":"Sản phẩm khác","isActive":1}',NULL,'Super Admin xóa thẻ sản phẩm minh họa.',NULL,NULL,'database_trigger','success','2026-12-13 07:51:29');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('catalog-demo-update:9ca82c88aca8bdb413277a4b126217ea','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'catalog.demo.update',NULL,NULL,NULL,NULL,'{"id":"demo-water-bottle","productName":"Bình nước cá nhân","categoryName":"Nhà cửa và đời sống","isActive":0}','{"id":"demo-water-bottle","productName":"Bình nước cá nhân","categoryName":"Nhà cửa và đời sống","isActive":0}','Super Admin cập nhật thẻ sản phẩm minh họa.',NULL,NULL,'database_trigger','success','2026-12-13 07:51:36');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('catalog-demo-delete:0d39be41a3bd6053db7af1ee5a959a55','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'catalog.demo.delete',NULL,NULL,NULL,NULL,'{"id":"demo-water-bottle","productName":"Bình nước cá nhân","categoryName":"Nhà cửa và đời sống","isActive":0}',NULL,'Super Admin xóa thẻ sản phẩm minh họa.',NULL,NULL,'database_trigger','success','2026-12-13 07:51:36');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('catalog-demo-update:4ea6501db6259760c22d3317b77656f7','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'catalog.demo.update',NULL,NULL,NULL,NULL,'{"id":"demo-home-planter","productName":"Chậu cây trang trí","categoryName":"Nhà cửa và đời sống","isActive":1}','{"id":"demo-home-planter","productName":"Chậu cây trang trí","categoryName":"Nhà cửa và đời sống","isActive":1}','Super Admin cập nhật thẻ sản phẩm minh họa.',NULL,NULL,'database_trigger','success','2026-12-13 07:51:41');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('catalog-demo-delete:65f02ce6fd1ae383a8d7c3d9f3cb5861','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'catalog.demo.delete',NULL,NULL,NULL,NULL,'{"id":"demo-home-planter","productName":"Chậu cây trang trí","categoryName":"Nhà cửa và đời sống","isActive":1}',NULL,'Super Admin xóa thẻ sản phẩm minh họa.',NULL,NULL,'database_trigger','success','2026-12-13 07:51:41');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:ebf431067c084bfef576a4049e33202a','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"PI","enabled":0,"version":29}','{"mode":"OKX_REFERENCE","displayMode":"PI","enabled":0,"version":30}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-13 08:36:56');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:5f1317822b3787ce0be709521577b671','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"PI","enabled":0,"version":30}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":31}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-13 08:37:28');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-market-refresh:abcdd53e509b1e0667e60efca36c687e','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.market.refresh',NULL,NULL,NULL,NULL,NULL,'{"instrument":"PI-USDT","rate":"0.05647","observedAt":"2026-12-13T08:39:26.047Z","source":"OKX"}','Super Admin làm mới tỷ giá tham chiếu OKX.',NULL,NULL,'database_trigger','success','2026-12-13 08:39:26');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-market-refresh:b19bc60dd0a03df34b77a2ab69f17f67','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.market.refresh',NULL,NULL,NULL,NULL,NULL,'{"instrument":"PI-USDT","rate":"0.05647","observedAt":"2026-12-13T08:39:28.065Z","source":"OKX"}','Super Admin làm mới tỷ giá tham chiếu OKX.',NULL,NULL,'database_trigger','success','2026-12-13 08:39:28');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-config:ce9112aaaa5e9cef84fdcb0d908b0df9','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.config.update',NULL,NULL,NULL,NULL,'{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":0,"version":31}','{"mode":"OKX_REFERENCE","displayMode":"BOTH","enabled":1,"version":32}','Super Admin cập nhật cấu hình giá toàn hệ thống.',NULL,NULL,'database_trigger','success','2026-12-13 08:39:32');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('product-review:4cf55e013b8b76b2ba469fcaed5f1dd5','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','eef6a084-4cd5-4670-b2b9-9ac79728d509',NULL,'catalog.product.approve',NULL,NULL,NULL,NULL,'{"productId":"dec73259-8a6d-4a94-8dc3-39792aeb3524","status":"pending"}','{"productId":"dec73259-8a6d-4a94-8dc3-39792aeb3524","status":"approved","productName":"Nhân Lạc Đỏ","priceVnd":90000,"piPricingMode":"market_reference","sellerFixedPricePi":null}','Duyệt sản phẩm',NULL,NULL,'database_trigger','success','2026-12-13 09:46:01');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('pricing-market-refresh:ec1399cc1e3fb253247948f1a378e6e1','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad',NULL,'pricing.market.refresh',NULL,NULL,NULL,NULL,NULL,'{"instrument":"PI-USDT","rate":"0.05694","observedAt":"2026-12-13T10:24:11.664Z","source":"OKX"}','Super Admin làm mới tỷ giá tham chiếu OKX.',NULL,NULL,'database_trigger','success','2026-12-13 10:24:12');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('product-review:c1c1c7119bfe08c33f8530ae4a6bfc1f','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','f8b3db37-4690-425a-8cea-5d43c3bfeaa9',NULL,'catalog.product.approve',NULL,NULL,NULL,NULL,'{"productId":"e4746c40-915e-4d61-8467-9e890c388ff9","status":"pending"}','{"productId":"e4746c40-915e-4d61-8467-9e890c388ff9","status":"approved","productName":"Nhân  Lạc Đỏ","priceVnd":100000,"piPricingMode":"market_reference","sellerFixedPricePi":null}','duyệt sản phẩm',NULL,NULL,'database_trigger','success','2026-12-13 10:25:34');
INSERT INTO "privileged_operation_audit_logs" ("operation_id","actor_user_id","target_user_id","approver_user_id","action_code","permission_code","scope_type","scope_id","scope_key","before_state","after_state","reason","approval_reference","environment_alias","source","outcome","created_at") VALUES('product-review:b15ee838ac91fcaaf7a1c7ead6a269f5','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','f8b3db37-4690-425a-8cea-5d43c3bfeaa9',NULL,'catalog.product.approve',NULL,NULL,NULL,NULL,'{"productId":"39f5d895-b9db-432a-8e85-2cd2a31886d2","status":"pending"}','{"productId":"39f5d895-b9db-432a-8e85-2cd2a31886d2","status":"approved","productName":"NHÂN LẠC ĐỎ","priceVnd":90000,"piPricingMode":"market_reference","sellerFixedPricePi":null}','DUYỆT SẢN PHẨM',NULL,NULL,'database_trigger','success','2026-12-13 10:28:17');
CREATE TABLE shopping_cart_items (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    quantity INTEGER NOT NULL
        CHECK (quantity > 0),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT,

    UNIQUE (user_id, product_id)
);
CREATE TABLE catalog_demo_products (
    id TEXT PRIMARY KEY
        CHECK (length(trim(id)) BETWEEN 1 AND 100),
    product_name TEXT NOT NULL
        CHECK (length(trim(product_name)) BETWEEN 2 AND 120),
    category_name TEXT NOT NULL
        CHECK (length(trim(category_name)) BETWEEN 1 AND 80),
    description TEXT NOT NULL
        CHECK (length(trim(description)) BETWEEN 1 AND 500),
    icon TEXT NOT NULL
        CHECK (length(trim(icon)) BETWEEN 1 AND 16),
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),
    display_order INTEGER NOT NULL DEFAULT 0
        CHECK (display_order >= 0),
    updated_by_user_id TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (updated_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
);
CREATE TABLE global_pricing_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    pricing_mode TEXT NOT NULL
        CHECK (pricing_mode IN ('FIXED', 'OKX_REFERENCE')),
    display_mode TEXT NOT NULL
        CHECK (display_mode IN ('PI', 'VND', 'BOTH')),
    is_enabled INTEGER NOT NULL DEFAULT 0
        CHECK (is_enabled IN (0, 1)),
    fixed_vnd_per_pi TEXT,
    usdt_vnd_rate TEXT,
    rounding_mode TEXT
        CHECK (
            rounding_mode IS NULL
            OR rounding_mode IN ('ceil', 'floor', 'half_up')
        ),
    pi_decimals INTEGER
        CHECK (pi_decimals IS NULL OR pi_decimals BETWEEN 0 AND 12),
    market_max_age_seconds INTEGER
        CHECK (
            market_max_age_seconds IS NULL
            OR market_max_age_seconds > 0
        ),
    version INTEGER NOT NULL DEFAULT 0 CHECK (version >= 0),
    updated_by_user_id TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (updated_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    CHECK (
        is_enabled = 0
        OR (
            rounding_mode IS NOT NULL
            AND pi_decimals IS NOT NULL
            AND (
                (
                    pricing_mode = 'FIXED'
                    AND fixed_vnd_per_pi IS NOT NULL
                    AND length(trim(fixed_vnd_per_pi)) > 0
                    AND usdt_vnd_rate IS NULL
                    AND market_max_age_seconds IS NULL
                )
                OR (
                    pricing_mode = 'OKX_REFERENCE'
                    AND fixed_vnd_per_pi IS NULL
                    AND usdt_vnd_rate IS NOT NULL
                    AND length(trim(usdt_vnd_rate)) > 0
                    AND market_max_age_seconds IS NOT NULL
                )
            )
        )
    )
);
INSERT INTO "global_pricing_settings" ("id","pricing_mode","display_mode","is_enabled","fixed_vnd_per_pi","usdt_vnd_rate","rounding_mode","pi_decimals","market_max_age_seconds","version","updated_by_user_id","created_at","updated_at") VALUES(1,'OKX_REFERENCE','BOTH',1,NULL,'26500','ceil',6,70,32,'4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2026-12-07 05:07:55','2026-12-13 08:39:32');
CREATE TABLE pricing_rate_snapshots (
    id TEXT PRIMARY KEY,
    instrument TEXT NOT NULL CHECK (instrument = 'PI-USDT'),
    pi_usdt_rate TEXT NOT NULL
        CHECK (length(trim(pi_usdt_rate)) > 0),
    observed_at TEXT NOT NULL,
    source TEXT NOT NULL CHECK (source = 'OKX'),
    created_by_user_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
);
INSERT INTO "pricing_rate_snapshots" ("id","instrument","pi_usdt_rate","observed_at","source","created_by_user_id","created_at") VALUES('173d90db-3065-4d94-acea-8aa69093cc12','PI-USDT','0.04971','2026-12-10T07:06:57.066Z','OKX','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2026-12-10 07:06:57');
INSERT INTO "pricing_rate_snapshots" ("id","instrument","pi_usdt_rate","observed_at","source","created_by_user_id","created_at") VALUES('f6e58232-1af8-42e8-bb60-20594c5c3779','PI-USDT','0.04971','2026-12-10T07:07:11.425Z','OKX','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2026-12-10 07:07:12');
INSERT INTO "pricing_rate_snapshots" ("id","instrument","pi_usdt_rate","observed_at","source","created_by_user_id","created_at") VALUES('c19eef33-bc8c-4931-a364-91ad7b785557','PI-USDT','0.04971','2026-12-10T07:08:28.071Z','OKX','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2026-12-10 07:08:29');
INSERT INTO "pricing_rate_snapshots" ("id","instrument","pi_usdt_rate","observed_at","source","created_by_user_id","created_at") VALUES('290ce4a7-aabe-416b-ab8b-d48b57eb9557','PI-USDT','0.05343','2026-12-12T12:35:08.070Z','OKX','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2026-12-12 12:35:08');
INSERT INTO "pricing_rate_snapshots" ("id","instrument","pi_usdt_rate","observed_at","source","created_by_user_id","created_at") VALUES('2735e337-1bf6-4ffd-ada7-9088584f88c9','PI-USDT','0.05647','2026-12-13T08:39:26.047Z','OKX','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2026-12-13 08:39:26');
INSERT INTO "pricing_rate_snapshots" ("id","instrument","pi_usdt_rate","observed_at","source","created_by_user_id","created_at") VALUES('5ff725f3-d948-4b85-a99d-f4773613f368','PI-USDT','0.05647','2026-12-13T08:39:28.065Z','OKX','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2026-12-13 08:39:28');
INSERT INTO "pricing_rate_snapshots" ("id","instrument","pi_usdt_rate","observed_at","source","created_by_user_id","created_at") VALUES('1d22815e-c6a4-4f11-968d-d6318a2335dd','PI-USDT','0.05694','2026-12-13T10:24:11.664Z','OKX','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2026-12-13 10:24:12');
CREATE TABLE product_review_submissions (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,
    seller_user_id TEXT NOT NULL,
    product_name TEXT NOT NULL,
    short_description TEXT,
    price_vnd INTEGER NOT NULL CHECK (price_vnd >= 0),
    pi_pricing_mode TEXT NOT NULL
        CHECK (
            pi_pricing_mode IN (
                'market_reference',
                'seller_fixed',
                'both'
            )
        ),
    seller_fixed_price_pi TEXT
        CHECK (
            seller_fixed_price_pi IS NULL
            OR length(trim(seller_fixed_price_pi)) BETWEEN 1 AND 40
        ),
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    review_note TEXT,
    reviewed_by TEXT,
    reviewed_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (seller_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (reviewed_by)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    CHECK (
        (
            pi_pricing_mode = 'market_reference'
            AND seller_fixed_price_pi IS NULL
        )
        OR (
            pi_pricing_mode IN ('seller_fixed', 'both')
            AND seller_fixed_price_pi IS NOT NULL
        )
    ),
    CHECK (
        (status = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL)
        OR
        (status <> 'pending' AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
    )
);
INSERT INTO "product_review_submissions" ("id","product_id","seller_user_id","product_name","short_description","price_vnd","pi_pricing_mode","seller_fixed_price_pi","status","review_note","reviewed_by","reviewed_at","created_at") VALUES('9e5695da-f997-4462-b9f8-d2cb64faaacb','124e9e3c-822d-4983-b680-9b9449119df7','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','nhân  lạc   đỏ','sản phẩm phục vụ bữa ăn gia',90000,'market_reference',NULL,'pending',NULL,NULL,NULL,'2026-12-10 00:32:24');
INSERT INTO "product_review_submissions" ("id","product_id","seller_user_id","product_name","short_description","price_vnd","pi_pricing_mode","seller_fixed_price_pi","status","review_note","reviewed_by","reviewed_at","created_at") VALUES('3aebb3dc-8c74-44a4-9d10-9ef1396ec7ca','dec73259-8a6d-4a94-8dc3-39792aeb3524','eef6a084-4cd5-4670-b2b9-9ac79728d509','Nhân Lạc Đỏ',replace('NHÂN LẠC ĐỎ HÒA AN – HƯƠNG VỊ ĐẶC SẢN QUÊ HƯƠNG VÙNG BIỂN\n\n**Nguồn gốc:** Xã Hòa An, huyện Thái Thụy, tỉnh Thái Bình (nay thuộc khu vực Thái Ninh, tỉnh Hưng Yên).\n\nNhân lạc đỏ Hòa An là sản phẩm nông nghiệp mang đậm hương vị quê hương vùng ven biển Thái Bình xưa. Cây lạc được trồng trên vùng đất cát ven biển với đặc điểm thổ nhưỡng riêng biệt: đất tơi xốp, thoát nước tốt, giàu khoáng chất tự nhiên và chịu ảnh hưởng của điều kiện khí hậu miền biển.\n\nChính điều kiện đất đai và khí hậu đặc trưng đã tạo nên nét riêng cho hạt lạc nơi đây. Lạc có lớp vỏ lụa màu đỏ đặc trưng, nhân chắc, vị bùi, béo tự nhiên và hương thơm hấp dẫn khi rang hoặc chế biến.\n\n**Đặc điểm nổi bật:**\n- Hạt lạc có lớp vỏ lụa màu đỏ tự nhiên.\n- Nhân chắc, vị bùi béo, thơm ngon.\n- Là nguyên liệu phù hợp để rang, luộc, làm muối lạc, dầu lạc và chế biến nhiều món ăn truyền thống.\n- Mang hương vị đặc trưng của vùng đất cát ven biển Hòa An.\n\n**Giá trị quê hương:**\n\nKhông chỉ là một loại nông sản quen thuộc, nhân lạc đỏ Hòa An còn gắn liền với hình ảnh đồng đất, người nông dân và truyền thống canh tác của vùng quê ven biển Thái Thụy. Mỗi hạt lạc là một phần hương vị quê nhà, kết tinh từ đất đai, nắng gió và công sức lao động của người nông dân.\n\n**Nhân lạc đỏ Hòa An – Đặc sản quê biển, thơm bùi hương vị truyền thống!**\n\nỦng hộ nông sản quê hương cũng chính là góp phần gìn giữ và phát triển những giá trị nông nghiệp truyền thống của địa phương.\n:::','\n',char(10)),90000,'market_reference',NULL,'approved','Duyệt sản phẩm','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2026-12-13 09:46:01','2026-12-12 10:12:58');
INSERT INTO "product_review_submissions" ("id","product_id","seller_user_id","product_name","short_description","price_vnd","pi_pricing_mode","seller_fixed_price_pi","status","review_note","reviewed_by","reviewed_at","created_at") VALUES('10853a1c-ca9f-4762-8a06-af91080e9830','e4746c40-915e-4d61-8467-9e890c388ff9','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','Nhân  Lạc Đỏ',replace('Nhân lạc đỏ Hòa An – Đặc sản quê hương vùng biển\n\nNhân lạc đỏ Hòa An được tuyển chọn từ những hạt lạc trồng tại xã Hòa An, huyện Thái Thụy, tỉnh Thái Bình (nay thuộc khu vực Thái Ninh, tỉnh Hưng Yên). Nhờ điều kiện thổ nhưỡng đất cát ven biển tơi xốp, giàu khoáng chất tự nhiên và khí hậu đặc trưng vùng biển, cây lạc sinh trưởng tốt, tạo nên những hạt lạc có lớp vỏ lụa màu đỏ tự nhiên, nhân chắc, béo bùi và thơm ngon. Sản phẩm được sơ chế, lựa chọn cẩn thận, phù hợp để rang, luộc, làm muối lạc, dầu lạc hoặc chế biến nhiều món ăn truyền thống. Không chỉ là nông sản sạch mang hương vị quê nhà, nhân lạc đỏ Hòa An còn chứa đựng tình cảm, công sức lao động của người nông dân vùng biển. Mỗi hạt lạc là một phần hương vị quê hương gửi đến khách hàng.','\n',char(10)),100000,'market_reference',NULL,'approved','duyệt sản phẩm','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2026-12-13 10:25:34','2026-12-13 08:15:37');
INSERT INTO "product_review_submissions" ("id","product_id","seller_user_id","product_name","short_description","price_vnd","pi_pricing_mode","seller_fixed_price_pi","status","review_note","reviewed_by","reviewed_at","created_at") VALUES('86beb34a-1034-4092-b2d9-af62e7c170b7','39f5d895-b9db-432a-8e85-2cd2a31886d2','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','NHÂN LẠC ĐỎ','Nhân lạc đỏ Hòa An – Đặc sản quê hương vùng biển Nhân lạc đỏ Hòa An được tuyển chọn từ những hạt lạc trồng tại xã Hòa An, huyện Thái Thụy, tỉnh Thái Bình (nay thuộc khu vực Thái Ninh, tỉnh Hưng Yên). Nhờ điều kiện thổ nhưỡng đất cát ven biển tơi xốp, giàu khoáng chất tự nhiên và khí hậu đặc trưng vùng biển, cây lạc sinh trưởng tốt, tạo nên những hạt lạc có lớp vỏ lụa màu đỏ tự nhiên, nhân chắc, béo bùi và thơm ngon. Sản phẩm được sơ chế, lựa chọn cẩn thận, phù hợp để rang, luộc, làm muối lạc, dầu lạc hoặc chế biến nhiều món ăn truyền thống. Không chỉ là nông sản sạch mang hương vị quê nhà, nhân lạc đỏ Hòa An còn chứa đựng tình cảm, công sức lao động của người nông dân vùng biển. Mỗi hạt lạc là một phần hương vị quê hương gửi đến khách hàng.',90000,'market_reference',NULL,'approved','DUYỆT SẢN PHẨM','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','2026-12-13 10:28:17','2026-12-13 10:27:20');
CREATE TABLE cms_articles (
    id TEXT PRIMARY KEY,
    current_revision_id TEXT,
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'published', 'archived')),
    created_by_user_id TEXT NOT NULL,
    updated_by_user_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    archived_at TEXT,
    FOREIGN KEY (current_revision_id)
        REFERENCES cms_article_revisions(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (created_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (updated_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    CHECK (
        (status = 'archived' AND archived_at IS NOT NULL)
        OR (status <> 'archived' AND archived_at IS NULL)
    )
);
CREATE TABLE cms_article_revisions (
    id TEXT PRIMARY KEY,
    article_id TEXT NOT NULL,
    revision_number INTEGER NOT NULL CHECK (revision_number > 0),
    base_revision_id TEXT,
    slug TEXT NOT NULL
        CHECK (
            length(slug) BETWEEN 3 AND 100
            AND slug = lower(slug)
            AND slug NOT GLOB '*[^a-z0-9-]*'
            AND slug NOT GLOB '-*'
            AND slug NOT GLOB '*-'
            AND instr(slug, '--') = 0
        ),
    title TEXT NOT NULL
        CHECK (length(trim(title)) BETWEEN 3 AND 160),
    excerpt TEXT NOT NULL DEFAULT ''
        CHECK (length(trim(excerpt)) <= 500),
    body TEXT NOT NULL
        CHECK (length(trim(body)) BETWEEN 20 AND 20000),
    created_by_user_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (article_id, revision_number),
    FOREIGN KEY (article_id)
        REFERENCES cms_articles(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (base_revision_id)
        REFERENCES cms_article_revisions(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (created_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
);
CREATE TABLE cms_published_articles (
    article_id TEXT PRIMARY KEY,
    revision_id TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    published_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    published_by_user_id TEXT NOT NULL,
    FOREIGN KEY (article_id)
        REFERENCES cms_articles(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (revision_id)
        REFERENCES cms_article_revisions(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (published_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
);
CREATE TABLE registration_campaigns (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL
        CHECK (length(trim(title)) BETWEEN 3 AND 160),
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'open', 'closed')),
    opens_at TEXT,
    closes_at TEXT,
    closed_at TEXT,
    retention_days INTEGER NOT NULL DEFAULT 30
        CHECK (retention_days > 0),
    updated_by_user_id TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (updated_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    CHECK (
        status <> 'open'
        OR (
            opens_at IS NOT NULL
            AND closes_at IS NOT NULL
            AND julianday(closes_at) > julianday(opens_at)
        )
    ),
    CHECK (
        (status = 'closed' AND closed_at IS NOT NULL)
        OR (status <> 'closed' AND closed_at IS NULL)
    )
);
INSERT INTO "registration_campaigns" ("id","title","status","opens_at","closes_at","closed_at","retention_days","updated_by_user_id","created_at","updated_at") VALUES('fireworks-tet-2027','Ghi nhận nhu cầu pháo hoa Tết 2027','draft',NULL,NULL,NULL,30,NULL,'2026-12-07 05:07:56','2026-12-07 05:07:56');
CREATE TABLE demand_registrations (
    id TEXT PRIMARY KEY,
    campaign_id TEXT NOT NULL,
    full_name TEXT NOT NULL
        CHECK (length(trim(full_name)) BETWEEN 2 AND 120),
    phone TEXT NOT NULL
        CHECK (length(trim(phone)) BETWEEN 9 AND 20),
    email TEXT NOT NULL
        CHECK (length(trim(email)) BETWEEN 3 AND 254),
    province TEXT NOT NULL
        CHECK (length(trim(province)) BETWEEN 2 AND 100),
    quantity INTEGER NOT NULL
        CHECK (quantity BETWEEN 1 AND 100000),
    preferred_delivery_time TEXT NOT NULL
        CHECK (length(trim(preferred_delivery_time)) BETWEEN 2 AND 100),
    consent_version TEXT NOT NULL
        CHECK (length(trim(consent_version)) BETWEEN 1 AND 40),
    consent_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    delete_token_hash TEXT NOT NULL UNIQUE
        CHECK (length(delete_token_hash) = 64),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (campaign_id)
        REFERENCES registration_campaigns(id)
        ON DELETE RESTRICT
);
CREATE TABLE registration_audit_events (
    id TEXT PRIMARY KEY,
    actor_user_id TEXT,
    registration_id TEXT,
    campaign_id TEXT NOT NULL,
    event_code TEXT NOT NULL
        CHECK (
            event_code IN (
                'submission.created',
                'submission.deleted',
                'submission.expired',
                'admin.viewed',
                'admin.exported'
            )
        ),
    record_count INTEGER NOT NULL DEFAULT 0
        CHECK (record_count >= 0),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (actor_user_id)
        REFERENCES users(id)
        ON DELETE SET NULL,
    FOREIGN KEY (campaign_id)
        REFERENCES registration_campaigns(id)
        ON DELETE RESTRICT
);
CREATE TABLE support_policy_gate (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    case_retention_days INTEGER
        CHECK (
            case_retention_days IS NULL
            OR case_retention_days > 0
        ),
    case_retention_policy TEXT NOT NULL DEFAULT ''
        CHECK (length(case_retention_policy) <= 5000),
    case_retention_approved INTEGER NOT NULL DEFAULT 0
        CHECK (case_retention_approved IN (0, 1)),
    severity_sla_policy TEXT NOT NULL DEFAULT ''
        CHECK (length(severity_sla_policy) <= 5000),
    severity_sla_approved INTEGER NOT NULL DEFAULT 0
        CHECK (severity_sla_approved IN (0, 1)),
    assignment_policy TEXT NOT NULL DEFAULT ''
        CHECK (length(assignment_policy) <= 5000),
    assignment_approved INTEGER NOT NULL DEFAULT 0
        CHECK (assignment_approved IN (0, 1)),
    attachment_policy TEXT NOT NULL DEFAULT ''
        CHECK (length(attachment_policy) <= 5000),
    attachment_approved INTEGER NOT NULL DEFAULT 0
        CHECK (attachment_approved IN (0, 1)),
    email_policy TEXT NOT NULL DEFAULT ''
        CHECK (length(email_policy) <= 5000),
    email_approved INTEGER NOT NULL DEFAULT 0
        CHECK (email_approved IN (0, 1)),
    ai_policy TEXT NOT NULL DEFAULT ''
        CHECK (length(ai_policy) <= 5000),
    ai_approved INTEGER NOT NULL DEFAULT 0
        CHECK (ai_approved IN (0, 1)),
    updated_by_user_id TEXT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (updated_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    CHECK (
        case_retention_approved = 0
        OR (
            case_retention_days IS NOT NULL
            AND length(trim(case_retention_policy)) >= 20
        )
    ),
    CHECK (
        severity_sla_approved = 0
        OR length(trim(severity_sla_policy)) >= 20
    ),
    CHECK (
        assignment_approved = 0
        OR length(trim(assignment_policy)) >= 20
    ),
    CHECK (
        attachment_approved = 0
        OR length(trim(attachment_policy)) >= 20
    ),
    CHECK (
        email_approved = 0
        OR length(trim(email_policy)) >= 20
    ),
    CHECK (
        ai_approved = 0
        OR length(trim(ai_policy)) >= 20
    )
);
INSERT INTO "support_policy_gate" ("id","case_retention_days","case_retention_policy","case_retention_approved","severity_sla_policy","severity_sla_approved","assignment_policy","assignment_approved","attachment_policy","attachment_approved","email_policy","email_approved","ai_policy","ai_approved","updated_by_user_id","updated_at") VALUES(1,NULL,'',0,'',0,'',0,'',0,'',0,'',0,NULL,'2026-12-07 05:07:57');
CREATE TABLE support_policy_versions (
    id TEXT PRIMARY KEY,
    version_number INTEGER NOT NULL UNIQUE CHECK (version_number > 0),
    case_retention_days INTEGER,
    case_retention_policy TEXT NOT NULL,
    case_retention_approved INTEGER NOT NULL
        CHECK (case_retention_approved IN (0, 1)),
    severity_sla_policy TEXT NOT NULL,
    severity_sla_approved INTEGER NOT NULL
        CHECK (severity_sla_approved IN (0, 1)),
    assignment_policy TEXT NOT NULL,
    assignment_approved INTEGER NOT NULL
        CHECK (assignment_approved IN (0, 1)),
    attachment_policy TEXT NOT NULL,
    attachment_approved INTEGER NOT NULL
        CHECK (attachment_approved IN (0, 1)),
    email_policy TEXT NOT NULL,
    email_approved INTEGER NOT NULL
        CHECK (email_approved IN (0, 1)),
    ai_policy TEXT NOT NULL,
    ai_approved INTEGER NOT NULL
        CHECK (ai_approved IN (0, 1)),
    changed_by_user_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (changed_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
);
CREATE TABLE support_runtime_gate (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    case_intake_enabled INTEGER NOT NULL DEFAULT 0
        CHECK (case_intake_enabled IN (0, 1)),
    updated_by_user_id TEXT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (updated_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
);
INSERT INTO "support_runtime_gate" ("id","case_intake_enabled","updated_by_user_id","updated_at") VALUES(1,0,NULL,'2026-12-07 08:03:47');
CREATE TABLE support_runtime_gate_versions (
    id TEXT PRIMARY KEY,
    version_number INTEGER NOT NULL UNIQUE CHECK (version_number > 0),
    case_intake_enabled INTEGER NOT NULL
        CHECK (case_intake_enabled IN (0, 1)),
    changed_by_user_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (changed_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
);
CREATE TABLE support_cases (
    id TEXT PRIMARY KEY,
    requester_user_id TEXT,
    category TEXT NOT NULL
        CHECK (length(trim(category)) BETWEEN 2 AND 64),
    subject TEXT NOT NULL
        CHECK (length(trim(subject)) BETWEEN 5 AND 160),
    status TEXT NOT NULL DEFAULT 'open'
        CHECK (
            status IN (
                'open',
                'in_progress',
                'waiting_on_user',
                'resolved',
                'closed'
            )
        ),
    created_at TEXT NOT NULL
        DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL
        DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    closed_at TEXT,
    updated_by_user_id TEXT,
    FOREIGN KEY (requester_user_id)
        REFERENCES users(id)
        ON DELETE SET NULL,
    FOREIGN KEY (updated_by_user_id)
        REFERENCES users(id)
        ON DELETE SET NULL,
    CHECK (
        (status = 'closed' AND closed_at IS NOT NULL)
        OR (status <> 'closed' AND closed_at IS NULL)
    )
);
CREATE TABLE support_case_messages (
    id TEXT PRIMARY KEY,
    case_id TEXT NOT NULL,
    sender_user_id TEXT,
    body TEXT NOT NULL
        CHECK (length(trim(body)) BETWEEN 1 AND 4000),
    created_at TEXT NOT NULL
        DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    FOREIGN KEY (case_id)
        REFERENCES support_cases(id)
        ON DELETE CASCADE,
    FOREIGN KEY (sender_user_id)
        REFERENCES users(id)
        ON DELETE SET NULL
);
CREATE TABLE support_case_events (
    id TEXT PRIMARY KEY,
    case_id TEXT NOT NULL,
    actor_user_id TEXT,
    event_code TEXT NOT NULL
        CHECK (
            event_code IN (
                'case.created',
                'case.status_changed',
                'message.created',
                'case.expired',
                'case.admin_viewed'
            )
        ),
    from_status TEXT,
    to_status TEXT,
    created_at TEXT NOT NULL
        DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    FOREIGN KEY (actor_user_id)
        REFERENCES users(id)
        ON DELETE SET NULL
);
CREATE TABLE ai_usage_logs (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    assistant_type TEXT NOT NULL
        CHECK (assistant_type IN ('user', 'seller', 'admin')),
    provider TEXT NOT NULL,
    model TEXT NOT NULL,
    input_tokens INTEGER NOT NULL DEFAULT 0,
    output_tokens INTEGER NOT NULL DEFAULT 0,
    total_tokens INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('d2644948-c1e6-44a1-b0e9-328e53791f62','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','seller','google','gemini-default',282,1066,2256,'2026-12-10 04:38:34');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('d160a29b-e0cc-44f3-8bae-53b16423ef7d','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','seller','google','gemini-default',0,0,0,'2026-12-11 03:17:57');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('3eac1f0e-81bc-4d17-b68c-d94dccb1aed9','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','seller','google','gemini-default',0,0,0,'2026-12-11 03:18:12');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('c740ca4c-a25e-4589-95fa-6a00a18c23b8','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','seller','google','gemini-default',0,0,0,'2026-12-11 03:18:16');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('bc164dd8-04f9-4ff9-a953-074c826e7b03','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','seller','google','gemini-default',0,0,0,'2026-12-11 03:18:47');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('fef80154-fc05-4d32-9d75-e03d044f1712','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','seller','google','gemini-default',0,0,0,'2026-12-11 03:57:02');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('e8a3963d-635c-4f5a-b975-0f96335713f9','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','seller','google','gemini-default',0,0,0,'2026-12-11 03:59:03');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('147dcd88-3200-4dca-aa52-995984ee41b8','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin','google','gemini-default',0,0,0,'2026-12-11 04:00:35');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('4984d8aa-1b33-4037-a629-a0791b4c02b3','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin','google','gemini-default',0,0,0,'2026-12-11 04:03:01');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('87b0baad-4374-42f8-bea1-82a7dacc912e','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin','google','gemini-default',0,0,0,'2026-12-11 04:05:20');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('dba73070-f82f-484f-8fc9-e10156857498','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin','google','gemini-default',0,0,0,'2026-12-11 07:06:51');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('f80603ff-75d7-4bf6-ac0b-d773a8c1dea8','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin','google','gemini-default',0,0,0,'2026-12-11 07:15:44');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('cede31e7-6b1b-45eb-b7bb-8dbc7453dd30','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin','google','gemini-default',0,0,0,'2026-12-11 07:16:24');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('e2339933-8537-4f2a-81c4-53fb66e8d6c7','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin','google','gemini-default',0,0,0,'2026-12-11 07:27:20');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('1912c947-d416-4082-9118-9bc8aacedeae','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin','google','gemini-default',0,0,0,'2026-12-11 07:34:25');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('95cbab8e-ed35-4b09-a4b3-bed4ec71bb90','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','seller','google','gemini-default',0,0,0,'2026-12-11 13:39:45');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('158ac0eb-8b7d-4e81-a9da-cbcde3efdcb2','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin','google','gemini-default',0,0,0,'2026-12-11 13:42:29');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('a0d5a3a9-dc86-4045-9433-8a7e0953ddc6','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','seller','google','gemini-default',0,0,0,'2026-12-11 15:55:20');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('c13e681a-8c2d-4321-8115-00a78b2e45cc','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin','google','gemini-default',0,0,0,'2026-12-11 15:56:27');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('7cb4cb7b-4cef-4b2a-ba1c-878458cf8b1b','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','seller','google','gemini-default',0,0,0,'2026-12-11 15:57:44');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('26159743-d5b1-4de2-8c92-aa7fb3ece470','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','seller','google','gemini-default',0,0,0,'2026-12-11 16:01:22');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('12ae4eb5-2e3e-4058-8204-f3f38c868240','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','seller','google','gemini-default',0,0,0,'2026-12-11 16:01:26');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('6aa00eea-b855-4ea5-9051-14da4cce6483','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin','google','gemini-default',0,0,0,'2026-12-11 16:02:30');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('934fbb0e-b01b-432d-906e-f993e56a2d47','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','admin','google','gemini-default',0,0,0,'2026-12-11 16:04:28');
INSERT INTO "ai_usage_logs" ("id","user_id","assistant_type","provider","model","input_tokens","output_tokens","total_tokens","created_at") VALUES('9d38fc94-d533-4a39-9cce-554a8c4b6f4a','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','seller','google','gemini-default',0,0,0,'2026-12-13 08:11:30');
CREATE TABLE admin_step_up_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    session_id TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    revoked_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    FOREIGN KEY (session_id)
        REFERENCES user_sessions(id)
        ON DELETE CASCADE
);
INSERT INTO "admin_step_up_sessions" ("id","user_id","session_id","expires_at","revoked_at","created_at") VALUES('cca177dc-f705-44a0-8206-e2a8918cc440','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','0c674c76-6959-436e-923d-97568aa027d0','2026-12-08 08:58:31',NULL,'2026-12-08 08:48:31');
INSERT INTO "admin_step_up_sessions" ("id","user_id","session_id","expires_at","revoked_at","created_at") VALUES('c5f284db-9189-4481-8c58-df76f5fe541a','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','ce5e1991-026e-409e-a142-080ff059366b','2026-12-08 12:53:00','2026-12-08 12:43:08','2026-12-08 12:43:00');
INSERT INTO "admin_step_up_sessions" ("id","user_id","session_id","expires_at","revoked_at","created_at") VALUES('60dba1c9-057a-497d-9d4f-f464792f14d4','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','ce5e1991-026e-409e-a142-080ff059366b','2026-12-08 12:53:08',NULL,'2026-12-08 12:43:08');
INSERT INTO "admin_step_up_sessions" ("id","user_id","session_id","expires_at","revoked_at","created_at") VALUES('142f0b37-3b16-4ebd-afdc-26487dcdf11e','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','be6b03be-7a2b-428c-9d8f-902010c412e9','2026-12-09 02:39:47',NULL,'2026-12-09 02:29:47');
INSERT INTO "admin_step_up_sessions" ("id","user_id","session_id","expires_at","revoked_at","created_at") VALUES('67b0e540-9edb-4eef-bb91-627e08d0aeb9','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','a068fd80-fbeb-43a7-9982-2990f1a0b1f9','2026-12-09 13:55:02',NULL,'2026-12-09 13:45:02');
INSERT INTO "admin_step_up_sessions" ("id","user_id","session_id","expires_at","revoked_at","created_at") VALUES('35e0233a-c7f0-4487-a6c0-880dac19892e','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','92cc07ac-148b-4381-9a79-83c19efb4e4d','2026-12-10 04:43:40',NULL,'2026-12-10 04:33:40');
INSERT INTO "admin_step_up_sessions" ("id","user_id","session_id","expires_at","revoked_at","created_at") VALUES('2997a224-790c-4d8f-a530-e5f133bf7aa0','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','231a7554-4aa4-4374-8135-88e5a59951d3','2026-12-11 04:10:19','2026-12-11 07:06:32','2026-12-11 04:00:19');
INSERT INTO "admin_step_up_sessions" ("id","user_id","session_id","expires_at","revoked_at","created_at") VALUES('3acca99d-69e8-4437-ab42-758be1a741fb','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','231a7554-4aa4-4374-8135-88e5a59951d3','2026-12-11 07:16:32','2026-12-11 07:27:04','2026-12-11 07:06:32');
INSERT INTO "admin_step_up_sessions" ("id","user_id","session_id","expires_at","revoked_at","created_at") VALUES('14b31c41-1c85-4636-a969-345871d51d9c','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','231a7554-4aa4-4374-8135-88e5a59951d3','2026-12-11 07:37:04',NULL,'2026-12-11 07:27:04');
INSERT INTO "admin_step_up_sessions" ("id","user_id","session_id","expires_at","revoked_at","created_at") VALUES('2e31f1e3-f8ff-47d1-a431-4cfe0297830a','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','ec34cb52-f5b1-4285-b1d0-87c8e76697e6','2026-12-11 11:09:18',NULL,'2026-12-11 10:59:18');
INSERT INTO "admin_step_up_sessions" ("id","user_id","session_id","expires_at","revoked_at","created_at") VALUES('a599f3cc-3bb0-4b45-85d6-bd5702ab1159','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','7c5bcc19-1f44-4a09-a686-7fc92f5a53e5','2026-12-11 13:52:17',NULL,'2026-12-11 13:42:17');
INSERT INTO "admin_step_up_sessions" ("id","user_id","session_id","expires_at","revoked_at","created_at") VALUES('b31297ca-5f3a-43b1-93fd-91aaf43b6305','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','db629bc8-2486-4133-b1c9-1aaa4b0416a5','2026-12-11 16:06:17',NULL,'2026-12-11 15:56:17');
INSERT INTO "admin_step_up_sessions" ("id","user_id","session_id","expires_at","revoked_at","created_at") VALUES('0903a928-c031-4c7c-97a0-5d393db2a79f','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','aa3a0e77-9e85-49d1-9643-75a97857c284','2026-12-11 16:12:16',NULL,'2026-12-11 16:02:16');
CREATE TABLE buyer_profiles (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    street_address TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "buyer_profiles" ("user_id","full_name","phone","street_address","updated_at") VALUES('f8b3db37-4690-425a-8cea-5d43c3bfeaa9','Tạ Thị Thùy','0383004261','Thôn Tân Hưng, Thái Ninh, Hưng Yên','2026-12-13 08:06:31');
CREATE TABLE buyer_addresses (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    address_line TEXT NOT NULL,
    label TEXT NOT NULL DEFAULT 'Nhà riêng',
    is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "buyer_addresses" ("id","user_id","recipient_name","phone","address_line","label","is_default","created_at","updated_at") VALUES('5e1be1aa-a653-44f8-bff0-02cc71636860','eef6a084-4cd5-4670-b2b9-9ac79728d509','Trần Văn Dĩnh','0961256384','thôn tân hưng, thái ninh, hưng yên','Nhà riêng',1,'2026-12-08 16:01:24','2026-12-08 16:01:24');
INSERT INTO "buyer_addresses" ("id","user_id","recipient_name","phone","address_line","label","is_default","created_at","updated_at") VALUES('9cf1bb22-f5ad-4144-8dca-60f8798e797a','f8b3db37-4690-425a-8cea-5d43c3bfeaa9','Tạ Thị Thùy','0383004261','Thôn Tân Hưng, Thái Ninh, Hưng Yên','Nhà riêng',1,'2026-12-13 08:07:05','2026-12-13 08:07:05');
CREATE TABLE ai_conversations (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    assistant_type TEXT NOT NULL
        CHECK (assistant_type IN ('seller', 'admin')),
    title TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TEXT,
    purge_after TEXT,
    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);
INSERT INTO "ai_conversations" ("id","user_id","assistant_type","title","created_at","updated_at","deleted_at","purge_after") VALUES('613da546-f958-498c-a2a0-7e5f65124b01','4527caaa-054b-4ff5-ae4b-f491e2c7d0ad','seller',NULL,'2026-12-10 04:38:51','2026-12-10 04:38:52',NULL,NULL);
CREATE TABLE ai_messages (
    id TEXT PRIMARY KEY NOT NULL,
    conversation_id TEXT NOT NULL,
    role TEXT NOT NULL
        CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    provider TEXT,
    model TEXT,
    input_tokens INTEGER NOT NULL DEFAULT 0,
    output_tokens INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (conversation_id)
        REFERENCES ai_conversations(id)
        ON DELETE CASCADE
);
INSERT INTO "ai_messages" ("id","conversation_id","role","content","provider","model","input_tokens","output_tokens","created_at") VALUES('3e881d94-430e-4b35-b00d-b38e704b08f5','613da546-f958-498c-a2a0-7e5f65124b01','user','Hãy giúp tôi mô tả sản phẩm nhân lạc đỏ',NULL,NULL,0,0,'2026-12-10 04:38:51');
INSERT INTO "ai_messages" ("id","conversation_id","role","content","provider","model","input_tokens","output_tokens","created_at") VALUES('a2063580-c09a-445b-9c34-715faa35a725','613da546-f958-498c-a2a0-7e5f65124b01','assistant',replace('Chào bạn, để giúp bạn đăng bán sản phẩm **Nhân lạc đỏ (đậu phộng đỏ)** một cách chuyên nghiệp và thu hút khách hàng trên Pi Market, tôi xin gợi ý bộ nội dung chi tiết dưới đây. \n\nBạn hãy kiểm tra lại các thông tin trong ngoặc vuông `[...]` để điều chỉnh cho đúng với thực tế sản phẩm của cửa hàng mình nhé:\n\n---\n\n### 1. Gợi ý Tiêu đề sản phẩm (Chọn 1 trong các mẫu sau):\n* **Mẫu 1 (Chuẩn SEO, đầy đủ):** Nhân Lạc Đỏ [Tên vùng trồng nếu có, vd: Nghệ An] Thơm Ngon, Chắc Hạt - Đậu Phộng Đỏ Tự Nhiên [Túi 500g/1kg]\n* **Mẫu 2 (Tập trung chất lượng/dinh dưỡng):** Nhân Lạc Đỏ Chọn Lọc Hạt Đều Bùi Béo - Chuyên Dùng Nấu Sữa Hạt, Rang Ăn Liền, Chế Biến Món Ăn\n* **Mẫu 3 (Ngắn gọn):** Lạc Đỏ Tự Nhiên Bóc Sẵn [Quy cách đóng gói] - Hạt Mới, Thơm Ngon\n\n---\n\n### 2. Danh mục & Thuộc tính sản phẩm gợi ý:\n* **Danh mục:** Bách hóa online > Thực phẩm khô > Các loại hạt & Ngũ cốc.\n* **Xuất xứ:** `[Điền nguồn gốc thực tế, ví dụ: Việt Nam / Nghệ An / Đắk Lắk...]`\n* **Quy cách đóng gói:** Túi zip / Hút chân không `[500g / 1kg]`\n* **Hạn sử dụng:** `[Ví dụ: 6 tháng hoặc 12 tháng kể từ ngày đóng gói]`\n* **Tình trạng:** Hạt khô, bóc vỏ tự nhiên, không chất bảo quản.\n\n---\n\n### 3. Mẫu Nội dung Mô tả Chi tiết:\n\n**MÔ TẢ SẢN PHẨM: NHÂN LẠC ĐỎ (ĐẬU PHỘNG ĐỎ) CHẤT LƯỢNG CAO**\n\nLạc đỏ (đậu phộng nhân đỏ) là loại nông sản quen thuộc nhưng giàu giá trị dinh dưỡng vượt trội. Lớp vỏ lụa màu đỏ chứa nhiều chất chống oxy hóa, hạt lạc tròn đều, khi ăn có vị bùi béo đậm đà và thơm hơn so với các loại lạc thông thường.\n\n**ĐIỂM NỔI BẬT CỦA SẢN PHẨM:**\n* **Chất lượng hạt:** Hạt được tuyển chọn kỹ lưỡng, hạt đều, mẩy, tỷ lệ hạt lép/hư hỏng cực thấp.\n* **100% Tự nhiên:** Không tẩm ướp, không chất bảo quản hay phẩm màu độc hại, giữ trọn hương vị nguyên bản.\n* **Hạt vụ mới:** Đảm bảo không hôi dầu, thơm bùi khi chế biến.\n\n**CÔNG DỤNG & CÁCH DÙNG PHỔ BIẾN:**\n* **Nấu sữa hạt:** Tạo màu sắc đẹp mắt và hương vị béo ngậy cho các món sữa hạt dinh dưỡng.\n* **Chế biến món ăn:** Dùng làm lạc rang muối, bơ đậu phộng, nấu chè, làm nộm, kho cùng thịt/cá hoặc làm nhân bánh.\n* **Thực đơn ăn kiêng:** Giàu protein, chất béo tốt và khoáng chất, phù hợp cho người ăn chay, Eat Clean, Keto.\n\n**HƯỚNG DẪN BẢO QUẢN:**\n* Bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp và nơi ẩm ướt.\n* Sau khi mở bao bì, nên đậy kín hoặc bảo quản trong ngăn mát tủ lạnh để lạc luôn giữ được độ giòn ngon và không bị ẩm mốc/hôi dầu.\n\n**CAM KẾT TỪ SHOP:**\n* Hàng chuẩn mô tả, đóng gói cẩn thận trước khi giao.\n* Hỗ trợ đổi trả nếu sản phẩm có lỗi từ nhà sản xuất (ẩm mốc, hôi dầu khi nhận hàng).\n\n---\n\n### 4. Từ khóa tìm kiếm gợi ý (Tags/Keywords):\n`#nhanlacdo` `#dauphongdo` `#lacdo` `#hatdinhduong` `#suahat` `#lacrang` `#nongsanviet`\n\n---\n\n*Lưu ý: Mọi thông tin về nguồn gốc, quy cách đóng gói và hạn sử dụng cần được bạn xác nhận chính xác trước khi đưa lên gian hàng.* \n\nNếu bạn muốn điều chỉnh riêng cho loại **lạc tươi**, **lạc sấy chín**, hoặc muốn tư vấn về cách định mức giá tham khảo, hãy phản hồi để tôi hỗ trợ thêm nhé!','\n',char(10)),'google','gemini-3.8-flash',282,1066,'2026-12-10 04:38:52');
DELETE FROM sqlite_sequence;
INSERT INTO "sqlite_sequence" ("name","seq") VALUES('d1_migrations',17);
CREATE INDEX idx_users_status
ON users(status);
CREATE INDEX idx_users_created_at
ON users(created_at);
CREATE INDEX idx_auth_methods_user
ON user_auth_methods(user_id);
CREATE INDEX idx_auth_methods_email
ON user_auth_methods(email);
CREATE INDEX idx_auth_methods_phone
ON user_auth_methods(phone);
CREATE INDEX idx_user_roles_user
ON user_roles(user_id, status);
CREATE INDEX idx_user_roles_role
ON user_roles(role_id, status);
CREATE INDEX idx_password_reset_user
ON password_reset_requests(user_id);
CREATE INDEX idx_password_reset_expiry
ON password_reset_requests(expires_at);
CREATE INDEX idx_verification_destination
ON verification_codes(destination, verification_type);
CREATE INDEX idx_sessions_user
ON user_sessions(user_id);
CREATE INDEX idx_sessions_expiry
ON user_sessions(expires_at);
CREATE INDEX idx_security_logs_user
ON security_audit_logs(user_id, created_at);
CREATE INDEX idx_security_logs_event
ON security_audit_logs(event_type, created_at);
CREATE INDEX idx_seller_applications_user
ON seller_applications(user_id);
CREATE INDEX idx_seller_applications_status
ON seller_applications(application_status, submitted_at);
CREATE INDEX idx_shops_owner
ON shops(owner_user_id);
CREATE INDEX idx_shops_status
ON shops(shop_status);
CREATE INDEX idx_shops_location
ON shops(province, district, ward);
CREATE INDEX idx_seller_reviews_application
ON seller_application_reviews(application_id, created_at);
CREATE INDEX idx_shop_status_history
ON shop_status_history(shop_id, created_at);
CREATE INDEX idx_shop_addresses_shop
ON shop_addresses(shop_id, address_type);
CREATE INDEX idx_seller_documents_application
ON seller_legal_documents(application_id);
CREATE INDEX idx_shop_staff_shop
ON shop_staff(shop_id, status);
CREATE INDEX idx_shop_staff_user
ON shop_staff(user_id, status);
CREATE INDEX idx_product_categories_parent
ON product_categories(parent_id);
CREATE INDEX idx_product_categories_active
ON product_categories(is_active, display_order);
CREATE INDEX idx_products_shop
ON products(shop_id);
CREATE INDEX idx_products_category
ON products(category_id);
CREATE INDEX idx_products_status
ON products(product_status);
CREATE INDEX idx_products_price
ON products(price_vnd);
CREATE INDEX idx_products_created
ON products(created_at);
CREATE INDEX idx_products_featured
ON products(is_featured, product_status);
CREATE INDEX idx_product_images_product
ON product_images(product_id, display_order);
CREATE UNIQUE INDEX idx_product_images_primary
ON product_images(product_id)
WHERE is_primary = 1;
CREATE INDEX idx_product_variants_product
ON product_variants(product_id);
CREATE INDEX idx_product_variants_sku
ON product_variants(sku);
CREATE UNIQUE INDEX idx_inventory_product_default
ON product_inventory(product_id)
WHERE variant_id IS NULL;
CREATE UNIQUE INDEX idx_inventory_product_variant
ON product_inventory(product_id, variant_id)
WHERE variant_id IS NOT NULL;
CREATE INDEX idx_inventory_low_stock
ON product_inventory(quantity_available, low_stock_threshold);
CREATE INDEX idx_inventory_movements_inventory
ON inventory_movements(inventory_id, created_at);
CREATE INDEX idx_inventory_movements_product
ON inventory_movements(product_id, created_at);
CREATE INDEX idx_inventory_movements_reference
ON inventory_movements(reference_type, reference_id);
CREATE INDEX idx_product_price_history_product
ON product_price_history(product_id, created_at);
CREATE INDEX idx_product_ai_product
ON product_ai_assistance(product_id);
CREATE INDEX idx_product_moderation_product
ON product_moderation_logs(product_id, created_at);
CREATE UNIQUE INDEX uq_user_roles_single_active_super_admin
ON user_roles(role_id)
WHERE role_id = 'role_super_admin'
  AND status = 'active';
CREATE INDEX idx_permission_catalog_module
ON permission_catalog(module_code, availability);
CREATE INDEX idx_admin_grant_requests_status
ON admin_grant_requests(status, created_at);
CREATE INDEX idx_admin_grant_requests_requester
ON admin_grant_requests(requested_by_user_id, created_at);
CREATE INDEX idx_admin_grant_requests_target
ON admin_grant_requests(target_user_id, status);
CREATE UNIQUE INDEX uq_admin_grant_request_pending_scope
ON admin_grant_requests(
    target_user_id,
    permission_code,
    scope_type,
    scope_key
)
WHERE status = 'pending';
CREATE INDEX idx_admin_permission_grants_target
ON admin_permission_grants(target_user_id, status, expires_at);
CREATE INDEX idx_admin_permission_grants_permission
ON admin_permission_grants(permission_code, status, expires_at);
CREATE INDEX idx_admin_permission_grants_scope
ON admin_permission_grants(scope_type, scope_id, status);
CREATE INDEX idx_admin_permission_grants_expiry
ON admin_permission_grants(expires_at, status);
CREATE UNIQUE INDEX uq_admin_permission_grant_active_scope
ON admin_permission_grants(
    target_user_id,
    permission_code,
    scope_type,
    scope_key
)
WHERE status = 'active';
CREATE INDEX idx_admin_approval_records_approver
ON admin_approval_records(approver_user_id, created_at);
CREATE INDEX idx_privileged_audit_actor
ON privileged_operation_audit_logs(actor_user_id, created_at);
CREATE INDEX idx_privileged_audit_target
ON privileged_operation_audit_logs(target_user_id, created_at);
CREATE INDEX idx_privileged_audit_action
ON privileged_operation_audit_logs(action_code, created_at);
CREATE UNIQUE INDEX uq_seller_applications_one_open_per_user
ON seller_applications(user_id)
WHERE application_status IN ('pending', 'under_review');
CREATE INDEX idx_shopping_cart_items_user
ON shopping_cart_items(user_id, updated_at);
CREATE INDEX idx_catalog_demo_products_active_order
ON catalog_demo_products(is_active, display_order, id);
CREATE INDEX idx_pricing_rate_snapshots_latest
ON pricing_rate_snapshots(created_at DESC, id);
CREATE UNIQUE INDEX uq_product_review_pending
ON product_review_submissions(product_id)
WHERE status = 'pending';
CREATE INDEX idx_product_review_queue
ON product_review_submissions(status, created_at, id);
CREATE INDEX idx_cms_articles_status_updated
ON cms_articles(status, updated_at DESC);
CREATE INDEX idx_cms_article_revisions_article
ON cms_article_revisions(article_id, revision_number DESC);
CREATE INDEX idx_cms_published_articles_date
ON cms_published_articles(published_at DESC);
CREATE INDEX idx_demand_registrations_campaign_created
ON demand_registrations(campaign_id, created_at DESC, id);
CREATE INDEX idx_demand_registrations_delete_token
ON demand_registrations(id, delete_token_hash);
CREATE INDEX idx_registration_audit_campaign_created
ON registration_audit_events(campaign_id, created_at DESC);
CREATE INDEX idx_support_policy_versions_created
ON support_policy_versions(created_at DESC, version_number DESC);
CREATE INDEX idx_support_cases_requester_updated
ON support_cases(requester_user_id, updated_at DESC, id);
CREATE INDEX idx_support_cases_status_updated
ON support_cases(status, updated_at DESC, id);
CREATE INDEX idx_support_case_messages_case_created
ON support_case_messages(case_id, created_at, id);
CREATE INDEX idx_support_case_events_case_created
ON support_case_events(case_id, created_at, id);
CREATE INDEX idx_ai_usage_logs_user_time
ON ai_usage_logs(user_id, created_at);
CREATE INDEX idx_ai_usage_logs_type_time
ON ai_usage_logs(assistant_type, created_at);
CREATE INDEX idx_admin_step_up_user_session
ON admin_step_up_sessions(user_id, session_id);
CREATE INDEX idx_admin_step_up_expiry
ON admin_step_up_sessions(expires_at);
CREATE INDEX idx_admin_step_up_active
ON admin_step_up_sessions(user_id, session_id, revoked_at, expires_at);
CREATE INDEX idx_buyer_addresses_user
ON buyer_addresses(user_id, is_default DESC, updated_at DESC);
CREATE UNIQUE INDEX idx_buyer_addresses_single_default
ON buyer_addresses(user_id) WHERE is_default = 1;
CREATE INDEX idx_ai_conversations_owner_type_updated
ON ai_conversations(
    user_id,
    assistant_type,
    deleted_at,
    updated_at
);
CREATE INDEX idx_ai_conversations_purge_after
ON ai_conversations(purge_after);
CREATE INDEX idx_ai_messages_conversation_created
ON ai_messages(conversation_id, created_at, id);
CREATE TRIGGER trg_user_roles_super_admin_no_expiry_insert
BEFORE INSERT ON user_roles
WHEN NEW.role_id = 'role_super_admin'
 AND NEW.status = 'active'
 AND NEW.expires_at IS NOT NULL
BEGIN
    SELECT RAISE(ABORT, 'super_admin_must_not_expire');
END;
CREATE TRIGGER trg_user_roles_super_admin_no_expiry_update
BEFORE UPDATE OF role_id, status, expires_at ON user_roles
WHEN NEW.role_id = 'role_super_admin'
 AND NEW.status = 'active'
 AND NEW.expires_at IS NOT NULL
BEGIN
    SELECT RAISE(ABORT, 'super_admin_must_not_expire');
END;
CREATE TRIGGER trg_users_invalidate_admin_grants
AFTER UPDATE OF status, email_verified ON users
WHEN (OLD.status = 'active' AND NEW.status <> 'active')
  OR (OLD.email_verified = 1 AND NEW.email_verified = 0)
BEGIN
    UPDATE users
    SET admin_grants_epoch = admin_grants_epoch + 1
    WHERE id = NEW.id;

    UPDATE user_roles
    SET status = 'revoked'
    WHERE user_id = NEW.id
      AND role_id IN ('role_admin', 'role_super_admin')
      AND status = 'active';

    INSERT INTO privileged_operation_audit_logs (
        operation_id,
        target_user_id,
        action_code,
        before_state,
        after_state,
        reason,
        approval_reference,
        source,
        outcome
    )
    VALUES (
        'account-admin-access-invalidated:' || NEW.id || ':' ||
            (OLD.admin_grants_epoch + 1),
        NEW.id,
        'admin.account_access.invalidated',
        json_object(
            'status', OLD.status,
            'emailVerified', OLD.email_verified,
            'adminGrantEpoch', OLD.admin_grants_epoch
        ),
        json_object(
            'status', NEW.status,
            'emailVerified', NEW.email_verified,
            'adminGrantEpoch', OLD.admin_grants_epoch + 1
        ),
        'Tài khoản không còn active hoặc email chưa xác minh.',
        'admin-grants-epoch:' || (OLD.admin_grants_epoch + 1),
        'database_trigger',
        'success'
    );
END;
CREATE TRIGGER trg_admin_grant_request_validate
BEFORE INSERT ON admin_grant_requests
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM users requester
        JOIN users target ON target.id = NEW.target_user_id
        WHERE requester.id = NEW.requested_by_user_id
          AND requester.status = 'active'
          AND requester.email_verified = 1
          AND target.status = 'active'
          AND target.email_verified = 1
          AND NOT EXISTS (
              SELECT 1
              FROM user_roles super_role
              JOIN roles super_role_def ON super_role_def.id = super_role.role_id
              WHERE super_role.user_id = target.id
                AND super_role_def.role_code = 'super_admin'
                AND super_role.status = 'active'
          )
    ) THEN RAISE(ABORT, 'grant_request_target_or_requester_inactive') END;

    SELECT CASE WHEN NEW.requested_by_user_id <> NEW.target_user_id
      AND NOT (
        EXISTS (
            SELECT 1
            FROM user_roles super_role
            JOIN roles super_role_def
              ON super_role_def.id = super_role.role_id
            WHERE super_role.user_id = NEW.requested_by_user_id
              AND super_role_def.role_code = 'super_admin'
              AND super_role.status = 'active'
              AND super_role.expires_at IS NULL
        )
        OR EXISTS (
            SELECT 1
            FROM user_roles admin_role
            JOIN roles admin_role_def
              ON admin_role_def.id = admin_role.role_id
            WHERE admin_role.user_id = NEW.requested_by_user_id
              AND admin_role_def.role_code = 'admin'
              AND admin_role.status = 'active'
              AND (
                  admin_role.expires_at IS NULL
                  OR julianday(admin_role.expires_at) > julianday('now')
              )
              AND EXISTS (
                  SELECT 1
                  FROM admin_permission_grants active_grant
                  JOIN permission_catalog active_permission
                    ON active_permission.permission_code =
                       active_grant.permission_code
                  JOIN users grant_user
                    ON grant_user.id = active_grant.target_user_id
                  WHERE active_grant.target_user_id = admin_role.user_id
                    AND active_grant.status = 'active'
                    AND active_permission.availability = 'enabled'
                    AND active_grant.account_grant_epoch =
                        grant_user.admin_grants_epoch
                    AND julianday(active_grant.starts_at) <= julianday('now')
                    AND julianday(active_grant.expires_at) > julianday('now')
              )
        )
      ) THEN RAISE(ABORT, 'grant_request_nomination_requires_active_admin') END;

    SELECT CASE WHEN julianday(NEW.requested_expires_at) <= julianday('now')
      THEN RAISE(ABORT, 'grant_request_expiry_must_be_future') END;

    SELECT CASE WHEN NEW.scope_type = 'user'
      AND NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.scope_id)
      THEN RAISE(ABORT, 'grant_request_user_scope_not_found') END;

    SELECT CASE WHEN NEW.scope_type = 'seller_application'
      AND NOT EXISTS (SELECT 1 FROM seller_applications WHERE id = NEW.scope_id)
      THEN RAISE(ABORT, 'grant_request_application_scope_not_found') END;

    SELECT CASE WHEN NEW.scope_type = 'shop'
      AND NOT EXISTS (SELECT 1 FROM shops WHERE id = NEW.scope_id)
      THEN RAISE(ABORT, 'grant_request_shop_scope_not_found') END;

    SELECT CASE WHEN NEW.scope_type = 'product'
      AND NOT EXISTS (SELECT 1 FROM products WHERE id = NEW.scope_id)
      THEN RAISE(ABORT, 'grant_request_product_scope_not_found') END;

    SELECT CASE WHEN NEW.scope_type = 'category'
      AND NOT EXISTS (SELECT 1 FROM product_categories WHERE id = NEW.scope_id)
      THEN RAISE(ABORT, 'grant_request_category_scope_not_found') END;
END;
CREATE TRIGGER trg_admin_grant_request_audit
AFTER INSERT ON admin_grant_requests
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id,
        actor_user_id,
        target_user_id,
        action_code,
        permission_code,
        scope_type,
        scope_id,
        scope_key,
        before_state,
        after_state,
        reason,
        approval_reference,
        environment_alias,
        source,
        outcome
    )
    VALUES (
        NEW.operation_id,
        NEW.requested_by_user_id,
        NEW.target_user_id,
        'admin.grant_request.created',
        NEW.permission_code,
        NEW.scope_type,
        NEW.scope_id,
        NEW.scope_key,
        NULL,
        json_object('status', 'pending', 'expiresAt', NEW.requested_expires_at),
        NEW.reason,
        NEW.id,
        NEW.environment_alias,
        'application',
        'success'
    );
END;
CREATE TRIGGER trg_admin_approval_validate
BEFORE INSERT ON admin_approval_records
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM admin_grant_requests request
        JOIN users approver ON approver.id = NEW.approver_user_id
        JOIN users target ON target.id = request.target_user_id
        WHERE request.id = NEW.request_id
          AND request.status = 'pending'
          AND approver.status = 'active'
          AND approver.email_verified = 1
          AND target.status = 'active'
          AND target.email_verified = 1
          AND request.target_user_id <> NEW.approver_user_id
          AND EXISTS (
              SELECT 1
              FROM user_roles super_role
              JOIN roles super_role_def ON super_role_def.id = super_role.role_id
              WHERE super_role.user_id = approver.id
                AND super_role_def.role_code = 'super_admin'
                AND super_role.status = 'active'
                AND super_role.expires_at IS NULL
          )
    ) THEN RAISE(ABORT, 'grant_approval_actor_or_request_invalid') END;

    SELECT CASE WHEN NEW.decision = 'approved'
      AND NOT EXISTS (
        SELECT 1
        FROM admin_grant_requests request
        JOIN users target ON target.id = request.target_user_id
        JOIN permission_catalog permission
          ON permission.permission_code = request.permission_code
        WHERE request.id = NEW.request_id
          AND permission.audience = 'admin'
          AND permission.availability = 'enabled'
          AND permission.risk_level IN ('low', 'medium')
          AND permission.requires_step_up = 0
          AND target.admin_grants_epoch >= 0
          AND julianday(request.requested_expires_at) > julianday('now')
          AND NOT EXISTS (
              SELECT 1
              FROM user_roles super_role
              JOIN roles super_role_def ON super_role_def.id = super_role.role_id
              WHERE super_role.user_id = target.id
                AND super_role_def.role_code = 'super_admin'
                AND super_role.status = 'active'
          )
      ) THEN RAISE(ABORT, 'grant_permission_locked_or_sensitive') END;
END;
CREATE TRIGGER trg_admin_approval_apply
AFTER INSERT ON admin_approval_records
BEGIN
    UPDATE admin_grant_requests
    SET status = NEW.decision,
        decided_by_user_id = NEW.approver_user_id,
        decided_at = NEW.created_at,
        decision_operation_id = NEW.operation_id,
        decision_reason = NEW.reason
    WHERE id = NEW.request_id
      AND status = 'pending';

    UPDATE admin_permission_grants
    SET status = CASE
            WHEN account_grant_epoch <> (
                SELECT admin_grants_epoch FROM users
                WHERE id = target_user_id
            )
              OR julianday(expires_at) <= julianday('now')
                THEN 'expired'
            ELSE 'revoked'
        END,
        status_changed_by_user_id = NEW.approver_user_id,
        status_changed_at = NEW.created_at,
        status_reason = CASE
            WHEN account_grant_epoch <> (
                SELECT admin_grants_epoch FROM users
                WHERE id = target_user_id
            ) THEN 'Tài khoản đã bị khóa hoặc đình chỉ trước khi cấp lại quyền.'
            WHEN julianday(expires_at) <= julianday('now')
                THEN 'Quyền cũ đã hết hạn trước khi cấp lại.'
            ELSE 'Quyền cũ được thay thế bằng grant đã phê duyệt.'
        END,
        status_operation_id = NEW.operation_id || ':replaced:' || id,
        status_environment_alias = NEW.environment_alias
    WHERE status = 'active'
      AND NEW.decision = 'approved'
      AND target_user_id = (
          SELECT target_user_id
          FROM admin_grant_requests
          WHERE id = NEW.request_id
      )
      AND (
          account_grant_epoch <> (
              SELECT admin_grants_epoch FROM users
              WHERE id = target_user_id
          )
          OR julianday(expires_at) <= julianday('now')
          OR (
              permission_code = (
                  SELECT permission_code
                  FROM admin_grant_requests
                  WHERE id = NEW.request_id
              )
              AND scope_type = (
                  SELECT scope_type
                  FROM admin_grant_requests
                  WHERE id = NEW.request_id
              )
              AND scope_key = (
                  SELECT scope_key
                  FROM admin_grant_requests
                  WHERE id = NEW.request_id
              )
          )
      );

    INSERT INTO admin_permission_grants (
        id,
        target_user_id,
        permission_code,
        scope_type,
        scope_id,
        scope_key,
        account_grant_epoch,
        status,
        granted_by_user_id,
        granted_at,
        starts_at,
        expires_at,
        reason,
        approval_reason,
        source_request_id,
        operation_id,
        environment_alias,
        status_operation_id
    )
    SELECT
        NEW.new_grant_id,
        request.target_user_id,
        request.permission_code,
        request.scope_type,
        request.scope_id,
        request.scope_key,
        target.admin_grants_epoch,
        'active',
        NEW.approver_user_id,
        NEW.created_at,
        NEW.created_at,
        request.requested_expires_at,
        request.reason,
        NEW.reason,
        request.id,
        NEW.operation_id,
        NEW.environment_alias,
        NEW.operation_id
    FROM admin_grant_requests request
    JOIN users target ON target.id = request.target_user_id
    WHERE request.id = NEW.request_id
      AND request.status = 'approved'
      AND request.decision_operation_id = NEW.operation_id
      AND NEW.decision = 'approved';
END;
CREATE TRIGGER trg_admin_approval_audit
AFTER INSERT ON admin_approval_records
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id,
        actor_user_id,
        target_user_id,
        approver_user_id,
        action_code,
        permission_code,
        scope_type,
        scope_id,
        scope_key,
        before_state,
        after_state,
        reason,
        approval_reference,
        environment_alias,
        source,
        outcome
    )
    SELECT
        NEW.operation_id || ':decision',
        NEW.approver_user_id,
        request.target_user_id,
        NEW.approver_user_id,
        'admin.grant_request.' || NEW.decision,
        request.permission_code,
        request.scope_type,
        request.scope_id,
        request.scope_key,
        json_object('status', 'pending'),
        json_object('status', NEW.decision),
        NEW.reason,
        NEW.approval_reference,
        NEW.environment_alias,
        'application',
        'success'
    FROM admin_grant_requests request
    WHERE request.id = NEW.request_id;
END;
CREATE TRIGGER trg_admin_grant_request_update_validate
BEFORE UPDATE ON admin_grant_requests
BEGIN
    SELECT CASE WHEN
        OLD.status <> 'pending'
        OR NEW.id IS NOT OLD.id
        OR NEW.target_user_id IS NOT OLD.target_user_id
        OR NEW.requested_by_user_id IS NOT OLD.requested_by_user_id
        OR NEW.permission_code IS NOT OLD.permission_code
        OR NEW.scope_type IS NOT OLD.scope_type
        OR NEW.scope_id IS NOT OLD.scope_id
        OR NEW.scope_key IS NOT OLD.scope_key
        OR NEW.requested_expires_at IS NOT OLD.requested_expires_at
        OR NEW.reason IS NOT OLD.reason
        OR NEW.operation_id IS NOT OLD.operation_id
        OR NEW.environment_alias IS NOT OLD.environment_alias
        OR NOT EXISTS (
            SELECT 1
            FROM admin_approval_records approval
            WHERE approval.request_id = OLD.id
              AND approval.approver_user_id = NEW.decided_by_user_id
              AND approval.decision = NEW.status
              AND approval.operation_id = NEW.decision_operation_id
              AND approval.reason = NEW.decision_reason
              AND approval.created_at = NEW.decided_at
        )
      THEN RAISE(ABORT, 'grant_request_decision_requires_approval_record') END;
END;
CREATE TRIGGER trg_admin_grant_validate
BEFORE INSERT ON admin_permission_grants
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM users target
        JOIN users approver ON approver.id = NEW.granted_by_user_id
        JOIN permission_catalog permission
          ON permission.permission_code = NEW.permission_code
        JOIN admin_grant_requests request
          ON request.id = NEW.source_request_id
        JOIN admin_approval_records approval
          ON approval.request_id = request.id
        WHERE target.id = NEW.target_user_id
          AND target.status = 'active'
          AND target.email_verified = 1
          AND target.admin_grants_epoch = NEW.account_grant_epoch
          AND approver.status = 'active'
          AND approver.email_verified = 1
          AND permission.audience = 'admin'
          AND permission.availability = 'enabled'
          AND permission.risk_level IN ('low', 'medium')
          AND permission.requires_step_up = 0
          AND request.status = 'approved'
          AND request.permission_code = NEW.permission_code
          AND request.scope_type = NEW.scope_type
          AND request.scope_key = NEW.scope_key
          AND approval.decision = 'approved'
          AND approval.approver_user_id = NEW.granted_by_user_id
          AND approval.operation_id = NEW.operation_id
    ) THEN RAISE(ABORT, 'grant_requires_valid_approval') END;
END;
CREATE TRIGGER trg_admin_grant_apply
AFTER INSERT ON admin_permission_grants
BEGIN
    INSERT INTO user_roles (
        id,
        user_id,
        role_id,
        granted_by,
        granted_at,
        expires_at,
        status
    )
    VALUES (
        'admin-role-' || NEW.target_user_id,
        NEW.target_user_id,
        'role_admin',
        NEW.granted_by_user_id,
        NEW.granted_at,
        NULL,
        'active'
    )
    ON CONFLICT(user_id, role_id) DO UPDATE SET
        granted_by = excluded.granted_by,
        granted_at = excluded.granted_at,
        expires_at = NULL,
        status = 'active';

    INSERT INTO privileged_operation_audit_logs (
        operation_id,
        actor_user_id,
        target_user_id,
        approver_user_id,
        action_code,
        permission_code,
        scope_type,
        scope_id,
        scope_key,
        before_state,
        after_state,
        reason,
        approval_reference,
        environment_alias,
        source,
        outcome
    )
    VALUES (
        NEW.operation_id,
        NEW.granted_by_user_id,
        NEW.target_user_id,
        NEW.granted_by_user_id,
        'admin.permission_grant.approved',
        NEW.permission_code,
        NEW.scope_type,
        NEW.scope_id,
        NEW.scope_key,
        json_object('status', 'absent'),
        json_object(
            'status', NEW.status,
            'accountGrantEpoch', NEW.account_grant_epoch,
            'expiresAt', NEW.expires_at
        ),
        NEW.approval_reason || ' | Request: ' || NEW.reason,
        NEW.source_request_id,
        NEW.environment_alias,
        'application',
        'success'
    );
END;
CREATE TRIGGER trg_admin_grant_update_validate
BEFORE UPDATE ON admin_permission_grants
BEGIN
    SELECT CASE WHEN
        NEW.id IS NOT OLD.id
        OR NEW.target_user_id IS NOT OLD.target_user_id
        OR NEW.permission_code IS NOT OLD.permission_code
        OR NEW.scope_type IS NOT OLD.scope_type
        OR NEW.scope_id IS NOT OLD.scope_id
        OR NEW.scope_key IS NOT OLD.scope_key
        OR NEW.account_grant_epoch IS NOT OLD.account_grant_epoch
        OR NEW.granted_by_user_id IS NOT OLD.granted_by_user_id
        OR NEW.granted_at IS NOT OLD.granted_at
        OR NEW.starts_at IS NOT OLD.starts_at
        OR NEW.expires_at IS NOT OLD.expires_at
        OR NEW.reason IS NOT OLD.reason
        OR NEW.source_request_id IS NOT OLD.source_request_id
        OR NEW.operation_id IS NOT OLD.operation_id
        OR NEW.environment_alias IS NOT OLD.environment_alias
        OR OLD.status <> 'active'
        OR NEW.status NOT IN ('revoked', 'expired', 'suspended')
        OR NEW.status = OLD.status
        OR NEW.status_operation_id IS OLD.status_operation_id
        OR length(trim(COALESCE(NEW.status_reason, ''))) < 10
      THEN RAISE(ABORT, 'grant_history_is_immutable') END;

    SELECT CASE WHEN NEW.status_changed_by_user_id IS NOT NULL
      AND NOT EXISTS (
        SELECT 1
        FROM users actor
        JOIN user_roles super_role ON super_role.user_id = actor.id
        JOIN roles role_def ON role_def.id = super_role.role_id
        WHERE actor.id = NEW.status_changed_by_user_id
          AND actor.status = 'active'
          AND actor.email_verified = 1
          AND role_def.role_code = 'super_admin'
          AND super_role.status = 'active'
          AND super_role.expires_at IS NULL
      ) THEN RAISE(ABORT, 'grant_status_change_requires_super_admin') END;

    SELECT CASE WHEN NEW.status_changed_by_user_id IS NULL
      AND NOT EXISTS (
        SELECT 1
        FROM users target
        WHERE target.id = NEW.target_user_id
          AND (
              target.status <> 'active'
              OR target.email_verified = 0
          )
      ) THEN RAISE(ABORT, 'system_grant_suspension_requires_inactive_account') END;

    SELECT CASE WHEN NEW.status_changed_by_user_id IS NOT NULL
      AND (
          NEW.status_environment_alias IS NULL
          OR NEW.status_environment_alias NOT IN ('local', 'staging', 'production')
      ) THEN RAISE(ABORT, 'grant_status_environment_required') END;
END;
CREATE TRIGGER trg_admin_grant_status_audit
AFTER UPDATE OF status ON admin_permission_grants
WHEN OLD.status = 'active'
 AND NEW.status IN ('revoked', 'expired', 'suspended')
BEGIN
    UPDATE user_roles
    SET status = 'revoked'
    WHERE user_id = NEW.target_user_id
      AND role_id = 'role_admin'
      AND status = 'active'
      AND NOT EXISTS (
          SELECT 1
          FROM admin_permission_grants remaining
          JOIN permission_catalog permission
            ON permission.permission_code = remaining.permission_code
          JOIN users target ON target.id = remaining.target_user_id
          WHERE remaining.target_user_id = NEW.target_user_id
            AND remaining.status = 'active'
            AND permission.availability = 'enabled'
            AND remaining.account_grant_epoch = target.admin_grants_epoch
            AND julianday(remaining.starts_at) <= julianday('now')
            AND julianday(remaining.expires_at) > julianday('now')
      );

    INSERT INTO privileged_operation_audit_logs (
        operation_id,
        actor_user_id,
        target_user_id,
        action_code,
        permission_code,
        scope_type,
        scope_id,
        scope_key,
        before_state,
        after_state,
        reason,
        approval_reference,
        environment_alias,
        source,
        outcome
    )
    VALUES (
        NEW.status_operation_id,
        NEW.status_changed_by_user_id,
        NEW.target_user_id,
        CASE NEW.status
            WHEN 'revoked' THEN 'admin.permission_grant.revoked'
            WHEN 'expired' THEN 'admin.permission_grant.expired'
            ELSE 'admin.permission_grant.suspended'
        END,
        NEW.permission_code,
        NEW.scope_type,
        NEW.scope_id,
        NEW.scope_key,
        json_object('status', OLD.status),
        json_object('status', NEW.status),
        NEW.status_reason,
        NEW.source_request_id,
        NEW.status_environment_alias,
        CASE
            WHEN NEW.status_changed_by_user_id IS NULL
                THEN 'database_trigger'
            ELSE 'application'
        END,
        'success'
    );
END;
CREATE TRIGGER trg_admin_grants_no_delete
BEFORE DELETE ON admin_permission_grants
BEGIN
    SELECT RAISE(ABORT, 'admin_grant_history_is_append_only');
END;
CREATE TRIGGER trg_admin_grant_requests_no_delete
BEFORE DELETE ON admin_grant_requests
BEGIN
    SELECT RAISE(ABORT, 'admin_grant_request_history_is_append_only');
END;
CREATE TRIGGER trg_admin_approval_records_no_update
BEFORE UPDATE ON admin_approval_records
BEGIN
    SELECT RAISE(ABORT, 'admin_approval_history_is_append_only');
END;
CREATE TRIGGER trg_admin_approval_records_no_delete
BEFORE DELETE ON admin_approval_records
BEGIN
    SELECT RAISE(ABORT, 'admin_approval_history_is_append_only');
END;
CREATE TRIGGER trg_privileged_audit_no_update
BEFORE UPDATE ON privileged_operation_audit_logs
BEGIN
    SELECT RAISE(ABORT, 'privileged_audit_is_append_only');
END;
CREATE TRIGGER trg_privileged_audit_no_delete
BEFORE DELETE ON privileged_operation_audit_logs
BEGIN
    SELECT RAISE(ABORT, 'privileged_audit_is_append_only');
END;
CREATE TRIGGER trg_catalog_demo_audit_insert
AFTER INSERT ON catalog_demo_products
WHEN NEW.updated_by_user_id IS NOT NULL
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'catalog-demo-create:' || lower(hex(randomblob(16))),
        NEW.updated_by_user_id,
        NEW.updated_by_user_id,
        'catalog.demo.create',
        NULL,
        json_object(
            'id', NEW.id,
            'productName', NEW.product_name,
            'categoryName', NEW.category_name,
            'isActive', NEW.is_active
        ),
        'Super Admin tạo thẻ sản phẩm minh họa.',
        'database_trigger',
        'success'
    );
END;
CREATE TRIGGER trg_catalog_demo_audit_update
AFTER UPDATE ON catalog_demo_products
WHEN NEW.updated_by_user_id IS NOT NULL
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'catalog-demo-update:' || lower(hex(randomblob(16))),
        NEW.updated_by_user_id,
        NEW.updated_by_user_id,
        'catalog.demo.update',
        json_object(
            'id', OLD.id,
            'productName', OLD.product_name,
            'categoryName', OLD.category_name,
            'isActive', OLD.is_active
        ),
        json_object(
            'id', NEW.id,
            'productName', NEW.product_name,
            'categoryName', NEW.category_name,
            'isActive', NEW.is_active
        ),
        'Super Admin cập nhật thẻ sản phẩm minh họa.',
        'database_trigger',
        'success'
    );
END;
CREATE TRIGGER trg_catalog_demo_audit_delete
AFTER DELETE ON catalog_demo_products
WHEN OLD.updated_by_user_id IS NOT NULL
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'catalog-demo-delete:' || lower(hex(randomblob(16))),
        OLD.updated_by_user_id,
        OLD.updated_by_user_id,
        'catalog.demo.delete',
        json_object(
            'id', OLD.id,
            'productName', OLD.product_name,
            'categoryName', OLD.category_name,
            'isActive', OLD.is_active
        ),
        NULL,
        'Super Admin xóa thẻ sản phẩm minh họa.',
        'database_trigger',
        'success'
    );
END;
CREATE TRIGGER trg_catalog_demo_require_actor_insert
BEFORE INSERT ON catalog_demo_products
WHEN NEW.updated_by_user_id IS NULL
BEGIN
    SELECT RAISE(ABORT, 'catalog_demo_actor_required');
END;
CREATE TRIGGER trg_catalog_demo_require_actor_update
BEFORE UPDATE ON catalog_demo_products
WHEN NEW.updated_by_user_id IS NULL
BEGIN
    SELECT RAISE(ABORT, 'catalog_demo_actor_required');
END;
CREATE TRIGGER trg_catalog_demo_require_actor_delete
BEFORE DELETE ON catalog_demo_products
WHEN OLD.updated_by_user_id IS NULL
BEGIN
    SELECT RAISE(ABORT, 'catalog_demo_actor_required');
END;
CREATE TRIGGER trg_pricing_settings_require_actor_update
BEFORE UPDATE ON global_pricing_settings
WHEN NEW.updated_by_user_id IS NULL
BEGIN
    SELECT RAISE(ABORT, 'pricing_settings_actor_required');
END;
CREATE TRIGGER trg_pricing_settings_audit_update
AFTER UPDATE ON global_pricing_settings
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'pricing-config:' || lower(hex(randomblob(16))),
        NEW.updated_by_user_id,
        NEW.updated_by_user_id,
        'pricing.config.update',
        json_object(
            'mode', OLD.pricing_mode,
            'displayMode', OLD.display_mode,
            'enabled', OLD.is_enabled,
            'version', OLD.version
        ),
        json_object(
            'mode', NEW.pricing_mode,
            'displayMode', NEW.display_mode,
            'enabled', NEW.is_enabled,
            'version', NEW.version
        ),
        'Super Admin cập nhật cấu hình giá toàn hệ thống.',
        'database_trigger',
        'success'
    );
END;
CREATE TRIGGER trg_pricing_snapshot_require_actor
BEFORE INSERT ON pricing_rate_snapshots
WHEN NEW.created_by_user_id IS NULL
BEGIN
    SELECT RAISE(ABORT, 'pricing_snapshot_actor_required');
END;
CREATE TRIGGER trg_pricing_snapshot_audit_insert
AFTER INSERT ON pricing_rate_snapshots
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        after_state, reason, source, outcome
    ) VALUES (
        'pricing-market-refresh:' || lower(hex(randomblob(16))),
        NEW.created_by_user_id,
        NEW.created_by_user_id,
        'pricing.market.refresh',
        json_object(
            'instrument', NEW.instrument,
            'rate', NEW.pi_usdt_rate,
            'observedAt', NEW.observed_at,
            'source', NEW.source
        ),
        'Super Admin làm mới tỷ giá tham chiếu OKX.',
        'database_trigger',
        'success'
    );
END;
CREATE TRIGGER trg_product_review_submission_validate
BEFORE INSERT ON product_review_submissions
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM products p
        INNER JOIN shops s ON s.id = p.shop_id
        INNER JOIN users seller ON seller.id = s.owner_user_id
        INNER JOIN user_roles ur
            ON ur.user_id = seller.id
           AND ur.role_id = 'role_seller'
           AND ur.status = 'active'
           AND (
                ur.expires_at IS NULL
                OR julianday(ur.expires_at) > julianday('now')
           )
        WHERE p.id = NEW.product_id
          AND s.owner_user_id = NEW.seller_user_id
          AND s.shop_status = 'active'
          AND seller.status = 'active'
          AND seller.email_verified = 1
          AND p.product_status IN ('draft', 'rejected')
          AND p.product_name = NEW.product_name
          AND p.short_description IS NEW.short_description
          AND p.price_vnd = NEW.price_vnd
          AND p.pi_pricing_mode = NEW.pi_pricing_mode
          AND p.seller_fixed_price_pi IS NEW.seller_fixed_price_pi
    ) THEN RAISE(ABORT, 'product_review_submission_not_eligible') END;
END;
CREATE TRIGGER trg_product_review_submission_mark_pending
AFTER INSERT ON product_review_submissions
BEGIN
    UPDATE products
    SET product_status = 'pending_review',
        updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.product_id
      AND product_status IN ('draft', 'rejected');
END;
CREATE TRIGGER trg_product_review_submission_snapshot_immutable
BEFORE UPDATE ON product_review_submissions
WHEN OLD.status = 'pending'
 AND (
    NEW.product_id IS NOT OLD.product_id
    OR NEW.seller_user_id IS NOT OLD.seller_user_id
    OR NEW.product_name IS NOT OLD.product_name
    OR NEW.short_description IS NOT OLD.short_description
    OR NEW.price_vnd IS NOT OLD.price_vnd
    OR NEW.pi_pricing_mode IS NOT OLD.pi_pricing_mode
    OR NEW.seller_fixed_price_pi IS NOT OLD.seller_fixed_price_pi
    OR NEW.created_at IS NOT OLD.created_at
 )
BEGIN
    SELECT RAISE(ABORT, 'product_review_proposal_is_immutable');
END;
CREATE TRIGGER trg_product_review_submission_update_guard
BEFORE UPDATE ON product_review_submissions
WHEN OLD.status <> 'pending'
  OR NEW.status NOT IN ('approved', 'rejected')
BEGIN
    SELECT RAISE(ABORT, 'product_review_submission_is_immutable');
END;
CREATE TRIGGER trg_product_review_submission_no_delete
BEFORE DELETE ON product_review_submissions
BEGIN
    SELECT RAISE(ABORT, 'product_review_history_is_immutable');
END;
CREATE TRIGGER trg_product_review_apply_decision
AFTER UPDATE OF status ON product_review_submissions
WHEN OLD.status = 'pending'
 AND NEW.status IN ('approved', 'rejected')
BEGIN
    UPDATE products
    SET product_name = NEW.product_name,
        short_description = NEW.short_description,
        price_vnd = NEW.price_vnd,
        pi_pricing_mode = NEW.pi_pricing_mode,
        seller_fixed_price_pi = NEW.seller_fixed_price_pi,
        product_status = NEW.status,
        moderation_note = NEW.review_note,
        moderated_by = NEW.reviewed_by,
        moderated_at = NEW.reviewed_at,
        published_at = CASE
            WHEN NEW.status = 'approved' THEN CURRENT_TIMESTAMP
            ELSE NULL
        END,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.product_id
      AND product_status = 'pending_review';

    INSERT INTO product_moderation_logs (
        id, product_id, moderator_user_id,
        previous_status, new_status, moderation_note
    ) VALUES (
        'product-review:' || lower(hex(randomblob(16))),
        NEW.product_id,
        NEW.reviewed_by,
        'pending_review',
        NEW.status,
        NEW.review_note
    );

    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'product-review:' || lower(hex(randomblob(16))),
        NEW.reviewed_by,
        NEW.seller_user_id,
        CASE
            WHEN NEW.status = 'approved'
                THEN 'catalog.product.approve'
            ELSE 'catalog.product.reject'
        END,
        json_object(
            'productId', NEW.product_id,
            'status', OLD.status
        ),
        json_object(
            'productId', NEW.product_id,
            'status', NEW.status,
            'productName', NEW.product_name,
            'priceVnd', NEW.price_vnd,
            'piPricingMode', NEW.pi_pricing_mode,
            'sellerFixedPricePi', NEW.seller_fixed_price_pi
        ),
        NEW.review_note,
        'database_trigger',
        'success'
    );
END;
CREATE TRIGGER trg_cms_article_validate_insert
BEFORE INSERT ON cms_articles
BEGIN
    SELECT CASE WHEN
        NEW.current_revision_id IS NOT NULL
        OR NEW.status <> 'draft'
        OR NEW.archived_at IS NOT NULL
        OR NEW.created_by_user_id <> NEW.updated_by_user_id
        OR NOT EXISTS (
            SELECT 1
            FROM users actor
            JOIN user_roles role_assignment
              ON role_assignment.user_id = actor.id
             AND role_assignment.status = 'active'
             AND role_assignment.expires_at IS NULL
            JOIN roles role_definition
              ON role_definition.id = role_assignment.role_id
             AND role_definition.role_code = 'super_admin'
            WHERE actor.id = NEW.created_by_user_id
              AND actor.status = 'active'
              AND actor.email_verified = 1
        )
      THEN RAISE(ABORT, 'cms_super_admin_required') END;
END;
CREATE TRIGGER trg_cms_article_validate_update
BEFORE UPDATE ON cms_articles
BEGIN
    SELECT CASE WHEN
        NEW.id IS NOT OLD.id
        OR NEW.created_by_user_id IS NOT OLD.created_by_user_id
        OR NEW.created_at IS NOT OLD.created_at
        OR NOT EXISTS (
            SELECT 1
            FROM users actor
            JOIN user_roles role_assignment
              ON role_assignment.user_id = actor.id
             AND role_assignment.status = 'active'
             AND role_assignment.expires_at IS NULL
            JOIN roles role_definition
              ON role_definition.id = role_assignment.role_id
             AND role_definition.role_code = 'super_admin'
            WHERE actor.id = NEW.updated_by_user_id
              AND actor.status = 'active'
              AND actor.email_verified = 1
        )
        OR (
            NEW.current_revision_id IS NOT OLD.current_revision_id
            AND NOT EXISTS (
                SELECT 1
                FROM cms_article_revisions revision
                WHERE revision.id = NEW.current_revision_id
                  AND revision.article_id = NEW.id
                  AND revision.created_by_user_id = NEW.updated_by_user_id
            )
        )
        OR (
            NEW.status = 'published'
            AND NOT EXISTS (
                SELECT 1
                FROM cms_published_articles publication
                WHERE publication.article_id = NEW.id
            )
        )
      THEN RAISE(ABORT, 'cms_article_update_invalid') END;
END;
CREATE TRIGGER trg_cms_revision_validate_insert
BEFORE INSERT ON cms_article_revisions
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM cms_articles article
        JOIN users actor ON actor.id = NEW.created_by_user_id
        JOIN user_roles role_assignment
          ON role_assignment.user_id = actor.id
         AND role_assignment.status = 'active'
         AND role_assignment.expires_at IS NULL
        JOIN roles role_definition
          ON role_definition.id = role_assignment.role_id
         AND role_definition.role_code = 'super_admin'
        WHERE article.id = NEW.article_id
          AND article.status <> 'archived'
          AND article.current_revision_id IS NEW.base_revision_id
          AND actor.status = 'active'
          AND actor.email_verified = 1
          AND NEW.revision_number = (
              SELECT COALESCE(MAX(revision.revision_number), 0) + 1
              FROM cms_article_revisions revision
              WHERE revision.article_id = NEW.article_id
          )
          AND (
              NEW.base_revision_id IS NULL
              OR EXISTS (
                  SELECT 1
                  FROM cms_article_revisions base
                  WHERE base.id = NEW.base_revision_id
                    AND base.article_id = NEW.article_id
              )
          )
    ) THEN RAISE(ABORT, 'cms_revision_conflict_or_actor_invalid') END;
END;
CREATE TRIGGER trg_cms_article_revision_pointer_validate
BEFORE UPDATE OF current_revision_id ON cms_articles
WHEN NEW.current_revision_id IS NOT NULL
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM cms_article_revisions revision
        WHERE revision.id = NEW.current_revision_id
          AND revision.article_id = NEW.id
          AND revision.created_by_user_id = NEW.updated_by_user_id
    ) THEN RAISE(ABORT, 'cms_revision_pointer_invalid') END;
END;
CREATE TRIGGER trg_cms_publication_validate_insert
BEFORE INSERT ON cms_published_articles
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM cms_articles article
        JOIN cms_article_revisions revision
          ON revision.id = NEW.revision_id
         AND revision.article_id = article.id
         AND revision.id = article.current_revision_id
         AND revision.slug = NEW.slug
        JOIN users actor ON actor.id = NEW.published_by_user_id
        JOIN user_roles role_assignment
          ON role_assignment.user_id = actor.id
         AND role_assignment.status = 'active'
         AND role_assignment.expires_at IS NULL
        JOIN roles role_definition
          ON role_definition.id = role_assignment.role_id
         AND role_definition.role_code = 'super_admin'
        WHERE article.id = NEW.article_id
          AND actor.status = 'active'
          AND actor.email_verified = 1
    ) THEN RAISE(ABORT, 'cms_publication_invalid') END;
END;
CREATE TRIGGER trg_cms_publication_validate_update
BEFORE UPDATE ON cms_published_articles
BEGIN
    SELECT CASE WHEN
        NEW.article_id IS NOT OLD.article_id
        OR NOT EXISTS (
            SELECT 1
            FROM cms_articles article
            JOIN cms_article_revisions revision
              ON revision.id = NEW.revision_id
             AND revision.article_id = article.id
             AND revision.id = article.current_revision_id
             AND revision.slug = NEW.slug
            JOIN users actor ON actor.id = NEW.published_by_user_id
            JOIN user_roles role_assignment
              ON role_assignment.user_id = actor.id
             AND role_assignment.status = 'active'
             AND role_assignment.expires_at IS NULL
            JOIN roles role_definition
              ON role_definition.id = role_assignment.role_id
             AND role_definition.role_code = 'super_admin'
            WHERE article.id = NEW.article_id
              AND actor.status = 'active'
              AND actor.email_verified = 1
        )
      THEN RAISE(ABORT, 'cms_publication_invalid') END;
END;
CREATE TRIGGER trg_cms_revision_audit
AFTER INSERT ON cms_article_revisions
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'cms-revision:' || NEW.id,
        NEW.created_by_user_id,
        NEW.created_by_user_id,
        CASE WHEN NEW.revision_number = 1
            THEN 'cms.content.created'
            ELSE 'cms.content.revised'
        END,
        NULL,
        json_object(
            'articleId', NEW.article_id,
            'revisionId', NEW.id,
            'revisionNumber', NEW.revision_number,
            'slug', NEW.slug,
            'title', NEW.title
        ),
        CASE WHEN NEW.revision_number = 1
            THEN 'Super Admin đã tạo bản nháp CMS.'
            ELSE 'Super Admin đã tạo phiên bản nội dung CMS.'
        END,
        'database_trigger',
        'success'
    );
END;
CREATE TRIGGER trg_cms_publication_audit_insert
AFTER INSERT ON cms_published_articles
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'cms-publish:' || lower(hex(randomblob(16))),
        NEW.published_by_user_id,
        NEW.published_by_user_id,
        'cms.content.published',
        NULL,
        json_object(
            'articleId', NEW.article_id,
            'revisionId', NEW.revision_id,
            'slug', NEW.slug
        ),
        'Super Admin đã xuất bản nội dung CMS.',
        'database_trigger',
        'success'
    );
END;
CREATE TRIGGER trg_cms_publication_audit_update
AFTER UPDATE ON cms_published_articles
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'cms-publish:' || lower(hex(randomblob(16))),
        NEW.published_by_user_id,
        NEW.published_by_user_id,
        'cms.content.published',
        json_object(
            'articleId', OLD.article_id,
            'revisionId', OLD.revision_id,
            'slug', OLD.slug
        ),
        json_object(
            'articleId', NEW.article_id,
            'revisionId', NEW.revision_id,
            'slug', NEW.slug
        ),
        'Super Admin đã cập nhật phiên bản xuất bản CMS.',
        'database_trigger',
        'success'
    );
END;
CREATE TRIGGER trg_cms_archive_audit
AFTER UPDATE OF status ON cms_articles
WHEN OLD.status <> 'archived' AND NEW.status = 'archived'
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'cms-archive:' || lower(hex(randomblob(16))),
        NEW.updated_by_user_id,
        NEW.updated_by_user_id,
        'cms.content.archived',
        json_object('articleId', NEW.id, 'status', OLD.status),
        json_object('articleId', NEW.id, 'status', NEW.status),
        'Super Admin đã lưu trữ nội dung CMS.',
        'database_trigger',
        'success'
    );
END;
CREATE TRIGGER trg_cms_articles_no_delete
BEFORE DELETE ON cms_articles
BEGIN
    SELECT RAISE(ABORT, 'cms_article_history_is_append_only');
END;
CREATE TRIGGER trg_cms_revisions_no_update
BEFORE UPDATE ON cms_article_revisions
BEGIN
    SELECT RAISE(ABORT, 'cms_revision_history_is_append_only');
END;
CREATE TRIGGER trg_cms_revisions_no_delete
BEFORE DELETE ON cms_article_revisions
BEGIN
    SELECT RAISE(ABORT, 'cms_revision_history_is_append_only');
END;
CREATE TRIGGER trg_cms_publications_no_delete
BEFORE DELETE ON cms_published_articles
BEGIN
    SELECT RAISE(ABORT, 'cms_publication_history_is_append_only');
END;
CREATE TRIGGER trg_registration_campaign_validate_update
BEFORE UPDATE ON registration_campaigns
BEGIN
    SELECT CASE WHEN
        NEW.id IS NOT OLD.id
        OR NEW.created_at IS NOT OLD.created_at
        OR NEW.updated_by_user_id IS NULL
        OR NOT EXISTS (
            SELECT 1
            FROM users actor
            JOIN user_roles role_assignment
              ON role_assignment.user_id = actor.id
             AND role_assignment.status = 'active'
             AND role_assignment.expires_at IS NULL
            JOIN roles role_definition
              ON role_definition.id = role_assignment.role_id
             AND role_definition.role_code = 'super_admin'
            WHERE actor.id = NEW.updated_by_user_id
              AND actor.status = 'active'
              AND actor.email_verified = 1
        )
      THEN RAISE(ABORT, 'registration_super_admin_required') END;
END;
CREATE TRIGGER trg_registration_campaign_audit
AFTER UPDATE ON registration_campaigns
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'registration-campaign:' || lower(hex(randomblob(16))),
        NEW.updated_by_user_id,
        NEW.updated_by_user_id,
        'registration.campaign.updated',
        json_object(
            'status', OLD.status,
            'opensAt', OLD.opens_at,
            'closesAt', OLD.closes_at,
            'closedAt', OLD.closed_at,
            'retentionDays', OLD.retention_days
        ),
        json_object(
            'status', NEW.status,
            'opensAt', NEW.opens_at,
            'closesAt', NEW.closes_at,
            'closedAt', NEW.closed_at,
            'retentionDays', NEW.retention_days
        ),
        'Super Admin đã cập nhật cấu hình chiến dịch đăng ký.',
        'database_trigger',
        'success'
    );
END;
CREATE TRIGGER trg_demand_registration_validate_insert
BEFORE INSERT ON demand_registrations
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM registration_campaigns campaign
        WHERE campaign.id = NEW.campaign_id
          AND campaign.status = 'open'
          AND campaign.opens_at IS NOT NULL
          AND campaign.closes_at IS NOT NULL
          AND julianday('now') >= julianday(campaign.opens_at)
          AND julianday('now') < julianday(campaign.closes_at)
          AND NEW.consent_version = 'registration-notice-v1'
    ) THEN RAISE(ABORT, 'registration_campaign_not_open_or_consent_missing') END;
END;
CREATE TRIGGER trg_demand_registration_audit_insert
AFTER INSERT ON demand_registrations
BEGIN
    INSERT INTO registration_audit_events (
        id, registration_id, campaign_id, event_code, record_count
    ) VALUES (
        'registration-created:' || NEW.id,
        NEW.id,
        NEW.campaign_id,
        'submission.created',
        1
    );
END;
CREATE TRIGGER trg_demand_registration_audit_delete
AFTER DELETE ON demand_registrations
BEGIN
    INSERT INTO registration_audit_events (
        id, registration_id, campaign_id, event_code, record_count
    ) VALUES (
        'registration-deleted:' || lower(hex(randomblob(16))),
        OLD.id,
        OLD.campaign_id,
        CASE WHEN EXISTS (
            SELECT 1
            FROM registration_campaigns campaign
            WHERE campaign.id = OLD.campaign_id
              AND julianday(COALESCE(campaign.closed_at, campaign.closes_at))
                  <= julianday(
                      'now',
                      '-' || campaign.retention_days || ' days'
                  )
        ) THEN 'submission.expired'
        ELSE 'submission.deleted' END,
        1
    );
END;
CREATE TRIGGER trg_registration_admin_audit_validate
BEFORE INSERT ON registration_audit_events
WHEN NEW.event_code IN ('admin.viewed', 'admin.exported')
BEGIN
    SELECT CASE WHEN
        NEW.actor_user_id IS NULL
        OR NEW.record_count < 0
        OR NOT EXISTS (
            SELECT 1
            FROM users actor
            JOIN user_roles role_assignment
              ON role_assignment.user_id = actor.id
             AND role_assignment.status = 'active'
             AND role_assignment.expires_at IS NULL
            JOIN roles role_definition
              ON role_definition.id = role_assignment.role_id
             AND role_definition.role_code = 'super_admin'
            WHERE actor.id = NEW.actor_user_id
              AND actor.status = 'active'
              AND actor.email_verified = 1
        )
      THEN RAISE(ABORT, 'registration_super_admin_required') END;
END;
CREATE TRIGGER trg_registration_audit_no_update
BEFORE UPDATE ON registration_audit_events
BEGIN
    SELECT RAISE(ABORT, 'registration_audit_is_append_only');
END;
CREATE TRIGGER trg_registration_audit_no_delete
BEFORE DELETE ON registration_audit_events
BEGIN
    SELECT RAISE(ABORT, 'registration_audit_is_append_only');
END;
CREATE TRIGGER trg_demand_registration_no_update
BEFORE UPDATE ON demand_registrations
BEGIN
    SELECT RAISE(ABORT, 'registration_records_are_immutable');
END;
CREATE TRIGGER trg_support_policy_gate_validate_update
BEFORE UPDATE ON support_policy_gate
BEGIN
    SELECT CASE WHEN
        NEW.id IS NOT OLD.id
        OR NEW.updated_by_user_id IS NULL
        OR NOT EXISTS (
            SELECT 1
            FROM users actor
            JOIN user_roles role_assignment
              ON role_assignment.user_id = actor.id
             AND role_assignment.status = 'active'
             AND role_assignment.expires_at IS NULL
            JOIN roles role_definition
              ON role_definition.id = role_assignment.role_id
             AND role_definition.role_code = 'super_admin'
            WHERE actor.id = NEW.updated_by_user_id
              AND actor.status = 'active'
              AND actor.email_verified = 1
        )
      THEN RAISE(ABORT, 'support_policy_super_admin_required') END;
END;
CREATE TRIGGER trg_support_policy_gate_audit
AFTER UPDATE ON support_policy_gate
BEGIN
    INSERT INTO support_policy_versions (
        id, version_number, case_retention_days, case_retention_policy,
        case_retention_approved, severity_sla_policy,
        severity_sla_approved, assignment_policy, assignment_approved,
        attachment_policy, attachment_approved, email_policy,
        email_approved, ai_policy, ai_approved, changed_by_user_id
    ) VALUES (
        'support-policy-version:' || lower(hex(randomblob(16))),
        (SELECT COALESCE(MAX(version_number), 0) + 1
         FROM support_policy_versions),
        NEW.case_retention_days,
        NEW.case_retention_policy,
        NEW.case_retention_approved,
        NEW.severity_sla_policy,
        NEW.severity_sla_approved,
        NEW.assignment_policy,
        NEW.assignment_approved,
        NEW.attachment_policy,
        NEW.attachment_approved,
        NEW.email_policy,
        NEW.email_approved,
        NEW.ai_policy,
        NEW.ai_approved,
        NEW.updated_by_user_id
    );

    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'support-policy:' || lower(hex(randomblob(16))),
        NEW.updated_by_user_id,
        NEW.updated_by_user_id,
        'support.policy_gate.updated',
        json_object(
            'retentionDays', OLD.case_retention_days,
            'retentionApproved', OLD.case_retention_approved,
            'severitySlaApproved', OLD.severity_sla_approved,
            'assignmentApproved', OLD.assignment_approved,
            'attachmentApproved', OLD.attachment_approved,
            'emailApproved', OLD.email_approved,
            'aiApproved', OLD.ai_approved
        ),
        json_object(
            'retentionDays', NEW.case_retention_days,
            'retentionApproved', NEW.case_retention_approved,
            'severitySlaApproved', NEW.severity_sla_approved,
            'assignmentApproved', NEW.assignment_approved,
            'attachmentApproved', NEW.attachment_approved,
            'emailApproved', NEW.email_approved,
            'aiApproved', NEW.ai_approved,
            'policyVersion', (
                SELECT MAX(version_number)
                FROM support_policy_versions
            ),
            'operationsEnabled', 0
        ),
        'Super Admin đã cập nhật hồ sơ chính sách hỗ trợ.',
        'database_trigger',
        'success'
    );
END;
CREATE TRIGGER trg_support_policy_gate_no_delete
BEFORE DELETE ON support_policy_gate
BEGIN
    SELECT RAISE(ABORT, 'support_policy_gate_is_append_only');
END;
CREATE TRIGGER trg_support_policy_versions_no_update
BEFORE UPDATE ON support_policy_versions
BEGIN
    SELECT RAISE(ABORT, 'support_policy_versions_are_append_only');
END;
CREATE TRIGGER trg_support_policy_versions_no_delete
BEFORE DELETE ON support_policy_versions
BEGIN
    SELECT RAISE(ABORT, 'support_policy_versions_are_append_only');
END;
CREATE TRIGGER trg_support_runtime_gate_validate_update
BEFORE UPDATE ON support_runtime_gate
BEGIN
    SELECT CASE WHEN
        NEW.id IS NOT OLD.id
        OR NEW.updated_by_user_id IS NULL
        OR NOT EXISTS (
            SELECT 1
            FROM users actor
            JOIN user_roles role_assignment
              ON role_assignment.user_id = actor.id
             AND role_assignment.status = 'active'
             AND role_assignment.expires_at IS NULL
            JOIN roles role_definition
              ON role_definition.id = role_assignment.role_id
             AND role_definition.role_code = 'super_admin'
            WHERE actor.id = NEW.updated_by_user_id
              AND actor.status = 'active'
              AND actor.email_verified = 1
        )
      THEN RAISE(ABORT, 'support_runtime_super_admin_required') END;

    SELECT CASE WHEN NEW.case_intake_enabled = 1
        AND NOT EXISTS (
            SELECT 1
            FROM support_policy_gate policy
            WHERE policy.id = 1
              AND policy.case_retention_approved = 1
              AND policy.case_retention_days IS NOT NULL
              AND length(trim(policy.case_retention_policy)) >= 20
        )
      THEN RAISE(ABORT, 'support_retention_policy_required') END;
END;
CREATE TRIGGER trg_support_runtime_gate_audit
AFTER UPDATE ON support_runtime_gate
BEGIN
    INSERT INTO support_runtime_gate_versions (
        id, version_number, case_intake_enabled, changed_by_user_id
    ) VALUES (
        'support-runtime-version:' || lower(hex(randomblob(16))),
        (SELECT COALESCE(MAX(version_number), 0) + 1
         FROM support_runtime_gate_versions),
        NEW.case_intake_enabled,
        NEW.updated_by_user_id
    );

    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'support-runtime:' || lower(hex(randomblob(16))),
        NEW.updated_by_user_id,
        NEW.updated_by_user_id,
        'support.runtime_gate.updated',
        json_object('caseIntakeEnabled', OLD.case_intake_enabled),
        json_object(
            'caseIntakeEnabled', NEW.case_intake_enabled,
            'runtimeGateVersion', (
                SELECT MAX(version_number)
                FROM support_runtime_gate_versions
            )
        ),
        'Super Admin đã cập nhật công tắc tiếp nhận case văn bản.',
        'database_trigger',
        'success'
    );
END;
CREATE TRIGGER trg_support_runtime_gate_no_delete
BEFORE DELETE ON support_runtime_gate
BEGIN
    SELECT RAISE(ABORT, 'support_runtime_gate_is_append_only');
END;
CREATE TRIGGER trg_support_runtime_versions_no_update
BEFORE UPDATE ON support_runtime_gate_versions
BEGIN
    SELECT RAISE(ABORT, 'support_runtime_versions_are_append_only');
END;
CREATE TRIGGER trg_support_runtime_versions_no_delete
BEFORE DELETE ON support_runtime_gate_versions
BEGIN
    SELECT RAISE(ABORT, 'support_runtime_versions_are_append_only');
END;
CREATE TRIGGER trg_support_disable_intake_without_retention
AFTER UPDATE ON support_policy_gate
WHEN NEW.case_retention_approved = 0
  OR NEW.case_retention_days IS NULL
BEGIN
    UPDATE support_runtime_gate
    SET case_intake_enabled = 0,
        updated_by_user_id = NEW.updated_by_user_id,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = 1
      AND case_intake_enabled = 1;
END;
CREATE TRIGGER trg_support_case_validate_insert
BEFORE INSERT ON support_cases
BEGIN
    SELECT CASE WHEN
        NEW.requester_user_id IS NULL
        OR NOT EXISTS (
            SELECT 1
            FROM users requester
            WHERE requester.id = NEW.requester_user_id
              AND requester.status = 'active'
              AND requester.email_verified = 1
        )
        OR NOT EXISTS (
            SELECT 1
            FROM support_runtime_gate runtime
            JOIN support_policy_gate policy ON policy.id = 1
            WHERE runtime.id = 1
              AND runtime.case_intake_enabled = 1
              AND policy.case_retention_approved = 1
              AND policy.case_retention_days IS NOT NULL
        )
      THEN RAISE(ABORT, 'support_case_intake_disabled_or_requester_inactive') END;
END;
CREATE TRIGGER trg_support_case_audit_insert
AFTER INSERT ON support_cases
BEGIN
    INSERT INTO support_case_events (
        id, case_id, actor_user_id, event_code, to_status
    ) VALUES (
        'support-case-created:' || lower(hex(randomblob(16))),
        NEW.id,
        NEW.requester_user_id,
        'case.created',
        NEW.status
    );
END;
CREATE TRIGGER trg_support_case_validate_update
BEFORE UPDATE ON support_cases
BEGIN
    SELECT CASE WHEN
        NEW.id IS NOT OLD.id
        OR NEW.requester_user_id IS NOT OLD.requester_user_id
        OR NEW.category IS NOT OLD.category
        OR NEW.subject IS NOT OLD.subject
        OR NEW.created_at IS NOT OLD.created_at
        OR NEW.updated_by_user_id IS NULL
        OR NOT EXISTS (
            SELECT 1
            FROM users actor
            JOIN user_roles role_assignment
              ON role_assignment.user_id = actor.id
             AND role_assignment.status = 'active'
             AND role_assignment.expires_at IS NULL
            JOIN roles role_definition
              ON role_definition.id = role_assignment.role_id
             AND role_definition.role_code = 'super_admin'
            WHERE actor.id = NEW.updated_by_user_id
              AND actor.status = 'active'
              AND actor.email_verified = 1
        )
      THEN RAISE(ABORT, 'support_case_super_admin_update_required') END;
END;
CREATE TRIGGER trg_support_case_audit_status_update
AFTER UPDATE ON support_cases
WHEN OLD.status <> NEW.status
BEGIN
    INSERT INTO support_case_events (
        id, case_id, actor_user_id, event_code, from_status, to_status
    ) VALUES (
        'support-case-status:' || lower(hex(randomblob(16))),
        NEW.id,
        NEW.updated_by_user_id,
        'case.status_changed',
        OLD.status,
        NEW.status
    );
END;
CREATE TRIGGER trg_support_case_validate_delete
BEFORE DELETE ON support_cases
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM support_policy_gate policy
        WHERE policy.id = 1
          AND policy.case_retention_approved = 1
          AND policy.case_retention_days IS NOT NULL
          AND OLD.status = 'closed'
          AND OLD.closed_at IS NOT NULL
          AND julianday(OLD.closed_at) + policy.case_retention_days
              <= julianday('now')
    ) THEN RAISE(ABORT, 'support_case_retention_not_elapsed') END;
END;
CREATE TRIGGER trg_support_case_audit_expiration
AFTER DELETE ON support_cases
BEGIN
    INSERT INTO support_case_events (
        id, case_id, actor_user_id, event_code, from_status, to_status
    ) VALUES (
        'support-case-expired:' || lower(hex(randomblob(16))),
        OLD.id,
        NULL,
        'case.expired',
        OLD.status,
        NULL
    );
END;
CREATE TRIGGER trg_support_case_message_validate_insert
BEFORE INSERT ON support_case_messages
BEGIN
    SELECT CASE WHEN
        NEW.sender_user_id IS NULL
        OR NOT EXISTS (
            SELECT 1
            FROM users sender
            WHERE sender.id = NEW.sender_user_id
              AND sender.status = 'active'
              AND sender.email_verified = 1
        )
        OR NOT EXISTS (
            SELECT 1
            FROM support_cases support_case
            WHERE support_case.id = NEW.case_id
              AND support_case.status <> 'closed'
              AND (
                  support_case.requester_user_id = NEW.sender_user_id
                  OR EXISTS (
                      SELECT 1
                      FROM user_roles role_assignment
                      JOIN roles role_definition
                        ON role_definition.id = role_assignment.role_id
                       AND role_definition.role_code = 'super_admin'
                      JOIN users actor
                        ON actor.id = role_assignment.user_id
                       AND actor.status = 'active'
                       AND actor.email_verified = 1
                      WHERE role_assignment.user_id = NEW.sender_user_id
                        AND role_assignment.status = 'active'
                        AND role_assignment.expires_at IS NULL
                  )
              )
        )
      THEN RAISE(ABORT, 'support_case_message_forbidden') END;
END;
CREATE TRIGGER trg_support_case_message_audit_insert
AFTER INSERT ON support_case_messages
BEGIN
    INSERT INTO support_case_events (
        id, case_id, actor_user_id, event_code
    ) VALUES (
        'support-case-message:' || lower(hex(randomblob(16))),
        NEW.case_id,
        NEW.sender_user_id,
        'message.created'
    );
END;
CREATE TRIGGER trg_support_case_event_validate_admin_view
BEFORE INSERT ON support_case_events
WHEN NEW.event_code = 'case.admin_viewed'
BEGIN
    SELECT CASE WHEN
        NEW.actor_user_id IS NULL
        OR NOT EXISTS (
            SELECT 1
            FROM users actor
            JOIN user_roles role_assignment
              ON role_assignment.user_id = actor.id
             AND role_assignment.status = 'active'
             AND role_assignment.expires_at IS NULL
            JOIN roles role_definition
              ON role_definition.id = role_assignment.role_id
             AND role_definition.role_code = 'super_admin'
            WHERE actor.id = NEW.actor_user_id
              AND actor.status = 'active'
              AND actor.email_verified = 1
        )
      THEN RAISE(ABORT, 'support_case_admin_audit_super_admin_required') END;
END;
CREATE TRIGGER trg_support_case_message_no_update
BEFORE UPDATE ON support_case_messages
BEGIN
    SELECT RAISE(ABORT, 'support_case_messages_are_append_only');
END;
CREATE TRIGGER trg_support_case_events_no_update
BEFORE UPDATE ON support_case_events
BEGIN
    SELECT RAISE(ABORT, 'support_case_events_are_append_only');
END;
CREATE TRIGGER trg_support_case_events_no_delete
BEFORE DELETE ON support_case_events
BEGIN
    SELECT RAISE(ABORT, 'support_case_events_are_append_only');
END;
CREATE TRIGGER trg_product_review_decision_validate
BEFORE UPDATE OF status ON product_review_submissions
WHEN OLD.status = 'pending'
BEGIN
    SELECT CASE
        WHEN NEW.status NOT IN ('approved', 'rejected')
        THEN RAISE(ABORT, 'invalid_product_review_decision')
    END;

    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM users reviewer
        INNER JOIN user_roles ur ON ur.user_id = reviewer.id
        INNER JOIN roles r ON r.id = ur.role_id
        WHERE reviewer.id = NEW.reviewed_by
          AND reviewer.status = 'active'
          AND reviewer.email_verified = 1
          AND r.role_code = 'super_admin'
          AND ur.status = 'active'
          AND ur.expires_at IS NULL
          AND NEW.reviewed_by <> NEW.seller_user_id
    )
    THEN RAISE(ABORT, 'product_review_super_admin_required')
    END;

    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM products p
        WHERE p.id = NEW.product_id
          AND p.product_status = 'pending_review'
    )
    THEN RAISE(ABORT, 'product_no_longer_pending_review')
    END;
END;
