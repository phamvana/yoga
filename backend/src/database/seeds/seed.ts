import AppDataSource from '../data-source';

interface SeedPose {
  categorySlug: string;
  styleSlugs: string[];
  slug: string;
  nameVi: string;
  sanskritName: string;
  description: string;
  instructions: string;
  benefits: string;
  precautions: string;
  difficulty: 'BEGINNER' | 'BASIC' | 'INTERMEDIATE' | 'ADVANCED';
  reviewStatus: 'APPROVED' | 'PENDING';
}

async function seed(): Promise<void> {
  await AppDataSource.initialize();
  try {
    // 1. Seed 6 core roles (03_USER_ROLES_PERMISSIONS.md)
    const roles = [
      ['USER', 'Người học/người tập Yoga'],
      ['TEACHER', 'Giáo viên Yoga'],
      ['STUDIO_OWNER', 'Chủ phòng tập'],
      ['CONTENT_EDITOR', 'Biên tập và duyệt nội dung'],
      ['MODERATOR', 'Kiểm duyệt nội dung cộng đồng'],
      ['ADMIN', 'Quản trị hệ thống'],
    ];

    for (const [name, description] of roles) {
      await AppDataSource.query(
        `
        INSERT INTO "roles" ("name", "description")
        VALUES ($1, $2)
        ON CONFLICT ("name") DO UPDATE SET "description" = EXCLUDED."description";
        `,
        [name, description],
      );
    }

    // 2. Seed 6 Yoga categories
    const categories = [
      ['tu-the-dung', 'Tư thế đứng', 'Nhóm tư thế giúp tăng sức mạnh chân và nền tảng vững vàng', 1],
      ['tu-the-ngoi', 'Tư thế ngồi', 'Nhóm tư thế hỗ trợ mở hông, kéo giãn và thiền định', 2],
      ['tu-the-gap-nguoi', 'Tư thế gập người', 'Nhóm tư thế giúp kéo giãn gân kheo và thư giãn cột sống', 3],
      ['tu-the-uon-lung', 'Tư thế uốn lưng', 'Nhóm tư thế mở ngực, cải thiện độ linh hoạt lưng và vai', 4],
      ['tu-the-thang-bang', 'Tư thế thăng bằng', 'Nhóm tư thế rèn sự tập trung và sức mạnh cơ lõi', 5],
      ['tu-the-phuc-hoi', 'Tư thế phục hồi', 'Nhóm tư thế nhẹ nhàng giúp thả lỏng cơ thể và điều hòa hơi thở', 6],
    ];

    const categoryIdBySlug = new Map<string, string>();
    for (const [slug, nameVi, description, sortOrder] of categories) {
      const [row] = await AppDataSource.query(
        `
        INSERT INTO "yoga_categories" ("slug", "name_vi", "description", "sort_order", "status")
        VALUES ($1, $2, $3, $4, 'ACTIVE')
        ON CONFLICT ("slug") DO UPDATE
          SET "name_vi" = EXCLUDED."name_vi",
              "description" = EXCLUDED."description",
              "sort_order" = EXCLUDED."sort_order"
        RETURNING "id";
        `,
        [slug, nameVi, description, sortOrder],
      );
      categoryIdBySlug.set(slug as string, row.id);
    }

    // 3. Seed 5 Yoga styles
    const styles = [
      ['hatha-yoga', 'Hatha Yoga', 'Nền tảng tập trung vào tư thế chậm rãi và hơi thở, phù hợp người mới'],
      ['vinyasa-yoga', 'Vinyasa Yoga', 'Chuỗi chuyển động uyển chuyển kết nối nhịp thở'],
      ['yin-yoga', 'Yin Yoga', 'Giữ tư thế lâu và nhẹ nhàng giúp kéo giãn sâu mô liên kết'],
      ['restorative-yoga', 'Yoga Phục Hồi', 'Thư giãn sâu, giảm căng thẳng với dụng cụ hỗ trợ'],
      ['ashtanga-yoga', 'Ashtanga Yoga', 'Chuỗi động tác kỷ luật có trình tự cố định giúp tăng thể lực'],
    ];

    const styleIdBySlug = new Map<string, string>();
    for (const [slug, nameVi, description] of styles) {
      const [row] = await AppDataSource.query(
        `
        INSERT INTO "yoga_styles" ("slug", "name_vi", "description", "status")
        VALUES ($1, $2, $3, 'ACTIVE')
        ON CONFLICT ("slug") DO UPDATE
          SET "name_vi" = EXCLUDED."name_vi",
              "description" = EXCLUDED."description"
        RETURNING "id";
        `,
        [slug, nameVi, description],
      );
      styleIdBySlug.set(slug, row.id);
    }

    // 4. Seed 15 Vietnamese + Sanskrit Yoga poses (14 APPROVED + 1 PENDING editorial queue sample)
    const samplePoses: SeedPose[] = [
      {
        categorySlug: 'tu-the-dung',
        styleSlugs: ['hatha-yoga', 'vinyasa-yoga'],
        slug: 'tu-the-trai-nui-tadasana',
        nameVi: 'Tư thế Trái Núi',
        sanskritName: 'Tadasana',
        description: 'Tư thế đứng nền tảng giúp nhận biết trục cột sống và cân bằng trọng tâm.',
        instructions:
          '1. Đứng thẳng, hai bàn chân mở rộng bằng hông hoặc khép nhẹ.\n2. Phân bổ lực đều lên lòng bàn chân, thả lỏng vai.\n3. Vươn đỉnh đầu lên cao, hít thở đều 5–8 nhịp.',
        benefits: 'Cải thiện tư thế đứng, tăng nhận thức cơ thể và ổn định nhịp thở.',
        precautions:
          'Dừng tập nếu chóng mặt hoặc đau khớp cổ chân/gối. Người mới có thể đứng tựa nhẹ lưng vào tường.',
        difficulty: 'BEGINNER',
        reviewStatus: 'APPROVED',
      },
      {
        categorySlug: 'tu-the-phuc-hoi',
        styleSlugs: ['hatha-yoga', 'yin-yoga', 'restorative-yoga'],
        slug: 'tu-the-em-be-balasana',
        nameVi: 'Tư thế Em Bé',
        sanskritName: 'Balasana',
        description: 'Tư thế nghỉ ngơi dịu nhẹ giúp thư giãn lưng dưới, vai và tâm trí.',
        instructions:
          '1. Quỳ trên thảm, hai ngón chân cái chạm nhau, gối mở thoải mái.\n2. Thở ra, gập người về trước, đặt trán chạm thảm hoặc gối đệm.\n3. Duỗi hai tay về trước hoặc đặt dọc thân, hít thở chậm và sâu.',
        benefits: 'Thả lỏng vùng thắt lưng, vai gáy và hỗ trợ điều hòa hơi thở.',
        precautions:
          'Người có chấn thương đầu gối nên lót khăn mềm dưới gối hoặc kê gạch dưới mông. Phụ nữ mang thai cần mở rộng gối hoặc hỏi ý kiến chuyên gia.',
        difficulty: 'BEGINNER',
        reviewStatus: 'APPROVED',
      },
      {
        categorySlug: 'tu-the-uon-lung',
        styleSlugs: ['hatha-yoga', 'vinyasa-yoga'],
        slug: 'tu-the-meo-bo-marjaryasana-bitilasana',
        nameVi: 'Tư thế Con Mèo - Con Bò',
        sanskritName: 'Marjaryasana - Bitilasana',
        description: 'Chuỗi chuyển động mềm mại làm ấm cột sống kết hợp nhịp hít thở.',
        instructions:
          '1. Vào tư thế cái bàn: cổ tay thẳng dưới vai, gối thẳng dưới hông.\n2. Hít vào, võng nhẹ lưng, mở ngực nhìn nhẹ về trước (Con Bò).\n3. Thở ra, cuộn tròn lưng lên cao, thu cằm nhẹ về ngực (Con Mèo).',
        benefits: 'Tăng độ linh hoạt cột sống, giảm căng cứng vai gáy sau khi ngồi lâu.',
        precautions:
          'Người đau cổ tay có thể nắm hờ bàn tay hoặc hạ cẳng tay lên gạch tập. Không bẻ gập cổ quá mức.',
        difficulty: 'BEGINNER',
        reviewStatus: 'APPROVED',
      },
      {
        categorySlug: 'tu-the-gap-nguoi',
        styleSlugs: ['hatha-yoga', 'vinyasa-yoga', 'ashtanga-yoga'],
        slug: 'tu-the-cho-up-mat-adho-mukha-svanasana',
        nameVi: 'Tư thế Chó Úp Mặt',
        sanskritName: 'Adho Mukha Svanasana',
        description: 'Tư thế kéo giãn toàn thân quen thuộc giúp mở vai và giãn cơ mặt sau chân.',
        instructions:
          '1. Từ tư thế cái bàn, chống mũi chân và nâng hông lên cao tạo hình chữ V ngược.\n2. Xòe rộng ngón tay, đẩy nhẹ ngực về phía đùi, giữ lưng thẳng.\n3. Có thể hơi chùng gối nếu gân kheo còn căng.',
        benefits: 'Kéo giãn gân kheo, bắp chân, vai và giúp tăng sức mạnh cánh tay.',
        precautions:
          'Tránh giữ lâu nếu bị hội chứng ống cổ tay nặng, tăng huyết áp chưa kiểm soát hoặc đau vai cấp tính.',
        difficulty: 'BEGINNER',
        reviewStatus: 'APPROVED',
      },
      {
        categorySlug: 'tu-the-uon-lung',
        styleSlugs: ['hatha-yoga', 'vinyasa-yoga'],
        slug: 'tu-the-ran-ho-mang-bhujangasana',
        nameVi: 'Tư thế Rắn Hổ Mang',
        sanskritName: 'Bhujangasana',
        description: 'Tư thế uốn lưng nhẹ giúp mở lồng ngực và kích hoạt cơ lưng trên.',
        instructions:
          '1. Nằm sấp, hai bàn tay đặt ngang ngực, khuỷu tay khép sát thân.\n2. Hít vào, ấn mu bàn chân xuống thảm, dùng cơ lưng nâng nhẹ ngực lên.\n3. Giữ vai hạ xa tai, cổ thẳng tự nhiên.',
        benefits: 'Hỗ trợ mở ngực, cải thiện tư thế gù vai và tăng sức mạnh vùng lưng.',
        precautions:
          'Không đẩy quá cao gây chèn ép thắt lưng. Tránh thực hiện nếu đang chấn thương lưng dưới hoặc mang thai.',
        difficulty: 'BEGINNER',
        reviewStatus: 'APPROVED',
      },
      {
        categorySlug: 'tu-the-dung',
        styleSlugs: ['hatha-yoga', 'vinyasa-yoga'],
        slug: 'tu-the-chien-binh-1-virabhadrasana-i',
        nameVi: 'Tư thế Chiến Binh I',
        sanskritName: 'Virabhadrasana I',
        description: 'Tư thế đứng mạnh mẽ giúp mở hông, tăng sức bền đùi và mở rộng lồng ngực.',
        instructions:
          '1. Bước chân phải về trước, gập gối tạo góc gần 90 độ, chân sau duỗi thẳng xoay nhẹ 45 độ.\n2. Hướng hông về trước, hít vào vươn hai tay qua đầu.\n3. Giữ 5 nhịp thở đều rồi đổi bên.',
        benefits: 'Tăng sức mạnh chân, cải thiện thăng bằng và tăng dung tích hít thở.',
        precautions:
          'Không để đầu gối trước vượt quá mũi chân. Người đau vai có thể chắp tay trước ngực thay vì giơ cao.',
        difficulty: 'BASIC',
        reviewStatus: 'APPROVED',
      },
      {
        categorySlug: 'tu-the-dung',
        styleSlugs: ['hatha-yoga', 'vinyasa-yoga', 'ashtanga-yoga'],
        slug: 'tu-the-chien-binh-2-virabhadrasana-ii',
        nameVi: 'Tư thế Chiến Binh II',
        sanskritName: 'Virabhadrasana II',
        description: 'Tư thế đứng mở hông giúp tăng sự vững chãi, sức bền chân và sự tập trung.',
        instructions:
          '1. Mở rộng hai chân, mũi chân trước hướng thẳng, bàn chân sau xoay ngang 90 độ.\n2. Gập gối trước thẳng hàng cổ chân, dang hai tay song song mặt sàn.\n3. Hướng ánh nhìn nhẹ qua đầu ngón tay trước.',
        benefits: 'Tăng cường cơ đùi, mở hông và cải thiện sức bền toàn thân.',
        precautions:
          'Giữ đầu gối trước không đổ vào trong. Dừng tập nếu thấy đau nhói khớp gối hoặc hông.',
        difficulty: 'BASIC',
        reviewStatus: 'APPROVED',
      },
      {
        categorySlug: 'tu-the-dung',
        styleSlugs: ['hatha-yoga', 'ashtanga-yoga'],
        slug: 'tu-the-tam-giac-trikonasana',
        nameVi: 'Tư thế Tam Giác',
        sanskritName: 'Trikonasana',
        description: 'Tư thế kéo giãn lườn, hông và gân kheo với trục cột sống duỗi dài.',
        instructions:
          '1. Đứng mở rộng chân, mũi chân trước hướng thẳng, hai tay dang ngang.\n2. Vươn dài thân về trước rồi hạ tay trước lên ống chân hoặc gạch Yoga.\n3. Tay còn lại vươn thẳng lên trần, mở nhẹ ngực.',
        benefits: 'Kéo giãn cơ liên sườn, hông, gân kheo và cải thiện khả năng giữ thăng bằng.',
        precautions:
          'Không khóa cứng khớp gối trước. Người đau cổ nên nhìn thẳng hoặc nhìn xuống sàn thay vì ngước lên.',
        difficulty: 'BASIC',
        reviewStatus: 'APPROVED',
      },
      {
        categorySlug: 'tu-the-thang-bang',
        styleSlugs: ['hatha-yoga', 'vinyasa-yoga'],
        slug: 'tu-the-cai-cay-vrikshasana',
        nameVi: 'Tư thế Cái Cây',
        sanskritName: 'Vrikshasana',
        description: 'Tư thế thăng bằng một chân giúp rèn sự tĩnh tâm và ổn định cổ chân.',
        instructions:
          '1. Đứng vững trên chân trái, đặt lòng bàn chân phải vào cổ chân hoặc đùi trong chân trái.\n2. Chắp tay trước ngực hoặc vươn lên cao.\n3. Tập trung mắt vào một điểm cố định trước mặt và hít thở đều.',
        benefits: 'Tăng khả năng giữ thăng bằng, củng cố cổ chân và rèn sự tập trung.',
        precautions:
          'Tuyệt đối không đặt bàn chân tì trực tiếp lên khớp gối trụ. Người mới nên đứng gần tường để hỗ trợ.',
        difficulty: 'BEGINNER',
        reviewStatus: 'APPROVED',
      },
      {
        categorySlug: 'tu-the-ngoi',
        styleSlugs: ['hatha-yoga', 'yin-yoga'],
        slug: 'tu-the-canh-buom-baddha-konasana',
        nameVi: 'Tư thế Cánh Bướm',
        sanskritName: 'Baddha Konasana',
        description: 'Tư thế ngồi mở khớp hông nhẹ nhàng, thích hợp để thư giãn cuối ngày.',
        instructions:
          '1. Ngồi thẳng lưng, áp hai lòng bàn chân vào nhau và mở hai gối sang hai bên.\n2. Hai tay ôm nhẹ cổ chân, giữ cột sống vươn thẳng.\n3. Thả lỏng vai, hít thở sâu trong 8–10 nhịp.',
        benefits: 'Hỗ trợ mở khớp hông, giảm căng cứng đùi trong và giúp tâm trí lắng dịu.',
        precautions:
          'Không dùng lực ép mạnh đầu gối xuống sàn. Có thể kê gối hoặc gạch dưới hai đùi nếu hông còn cứng.',
        difficulty: 'BEGINNER',
        reviewStatus: 'APPROVED',
      },
      {
        categorySlug: 'tu-the-gap-nguoi',
        styleSlugs: ['hatha-yoga', 'yin-yoga'],
        slug: 'tu-the-ngoi-gap-nguoi-paschimottanasana',
        nameVi: 'Tư thế Ngồi Gập Người Về Trước',
        sanskritName: 'Paschimottanasana',
        description: 'Tư thế kéo giãn toàn bộ mặt sau cơ thể từ gót chân đến lưng trên.',
        instructions:
          '1. Ngồi duỗi thẳng hai chân về trước, dựng mũi chân nhẹ.\n2. Hít vào vươn dài cột sống, thở ra gập từ khớp hông về trước.\n3. Đặt tay lên ống chân, dây tập hoặc bàn chân mà không gù lưng quá mức.',
        benefits: 'Kéo giãn gân kheo và cơ dọc cột sống, hỗ trợ thư giãn hệ thần kinh.',
        precautions:
          'Người đau thắt lưng hoặc thoát vị đĩa đệm cần chùng nhẹ gối, ngồi kê chăn mỏng dưới mông và tránh gập sâu.',
        difficulty: 'BASIC',
        reviewStatus: 'APPROVED',
      },
      {
        categorySlug: 'tu-the-uon-lung',
        styleSlugs: ['hatha-yoga', 'restorative-yoga'],
        slug: 'tu-the-cay-cau-setu-bandhasana',
        nameVi: 'Tư thế Cây Cầu',
        sanskritName: 'Setu Bandhasana',
        description: 'Tư thế nâng hông nhẹ giúp kích hoạt cơ mông, đùi sau và mở vùng ngực.',
        instructions:
          '1. Nằm ngửa, co hai gối, bàn chân đặt song song mở rộng bằng hông.\n2. Hít vào, ấn đều bàn chân và nâng hông lên cao.\n3. Giữ gối thẳng hàng cổ chân, không mở rộng gối ra ngoài.',
        benefits: 'Tăng sức mạnh lưng dưới, cơ mông và giảm mỏi sau thời gian ngồi lâu.',
        precautions:
          'Không quay đầu sang hai bên khi đang nâng hông. Tránh tập khi đang chấn thương cổ nặng.',
        difficulty: 'BEGINNER',
        reviewStatus: 'APPROVED',
      },
      {
        categorySlug: 'tu-the-phuc-hoi',
        styleSlugs: ['hatha-yoga', 'yin-yoga', 'restorative-yoga'],
        slug: 'tu-the-xac-chet-savasana',
        nameVi: 'Tư thế Thư Giãn Sâu',
        sanskritName: 'Savasana',
        description: 'Tư thế kết thúc buổi tập giúp cơ thể hấp thụ lợi ích luyện tập và hồi phục.',
        instructions:
          '1. Nằm ngửa thoải mái, hai chân mở tự nhiên, hai tay xuôi thân lòng bàn tay ngửa.\n2. Khép nhẹ mắt, thả lỏng từ trán, hàm, vai đến ngón chân.\n3. Quan sát hơi thở tự nhiên trong 3–5 phút.',
        benefits: 'Giảm căng thẳng thần kinh, hạ nhịp tim và mang lại cảm giác cân bằng.',
        precautions:
          'Người đau lưng dưới có thể kê gối tròn dưới khoeo gối. Phụ nữ mang thai giai đoạn sau nên nằm nghiêng sang trái.',
        difficulty: 'BEGINNER',
        reviewStatus: 'APPROVED',
      },
      {
        categorySlug: 'tu-the-thang-bang',
        styleSlugs: ['vinyasa-yoga', 'ashtanga-yoga'],
        slug: 'tu-the-con-qua-bakasana',
        nameVi: 'Tư thế Con Quạ',
        sanskritName: 'Bakasana',
        description: 'Tư thế thăng bằng tay trung cấp giúp phát triển sức mạnh cơ lõi và cổ tay.',
        instructions:
          '1. Ngồi xổm, chống hai tay vững chắc xuống thảm rộng bằng vai.\n2. Nâng hông, tựa nhẹ hai gối lên mặt sau bắp tay và dồn trọng tâm về trước.\n3. Từ từ nhấc từng bàn chân khỏi sàn, siết nhẹ cơ bụng.',
        benefits: 'Tăng sức mạnh cổ tay, cánh tay, cơ lõi và khả năng kiểm soát trọng tâm.',
        precautions:
          'Đặt gối mềm phía trước đầu khi mới luyện tập. Không tập nếu đang chấn thương cổ tay, vai hoặc mang thai.',
        difficulty: 'INTERMEDIATE',
        reviewStatus: 'APPROVED',
      },
      {
        categorySlug: 'tu-the-uon-lung',
        styleSlugs: ['hatha-yoga', 'ashtanga-yoga'],
        slug: 'tu-the-banh-xe-urdhva-dhanurasana',
        nameVi: 'Tư thế Bánh Xe',
        sanskritName: 'Urdhva Dhanurasana',
        description: 'Tư thế uốn lưng sâu nâng cao giúp mở toàn bộ mặt trước cơ thể.',
        instructions:
          '1. Nằm ngửa, co gối, đặt hai bàn tay cạnh tai hướng mũi tay về vai.\n2. Hít vào, ấn chắc tay và chân để nâng hông và ngực rời khỏi thảm.\n3. Giữ hơi thở đều, hạ người xuống từ từ theo từng đốt sống.',
        benefits: 'Tăng độ linh hoạt cột sống, mở rộng vai ngực và tăng cường sức mạnh tứ chi.',
        precautions:
          'Chỉ tập sau khi khởi động kỹ vai, lưng và hông dưới hướng dẫn giáo viên. Tránh nếu có bệnh lý cột sống, cổ tay hoặc huyết áp.',
        difficulty: 'ADVANCED',
        reviewStatus: 'PENDING', // Mẫu chờ duyệt để kiểm chứng luồng Admin/Editor approval
      },
    ];

    for (const pose of samplePoses) {
      const categoryId = categoryIdBySlug.get(pose.categorySlug) ?? null;
      const [poseRow] = await AppDataSource.query(
        `
        INSERT INTO "yoga_poses" (
          "category_id", "name_vi", "sanskrit_name", "slug",
          "description", "instructions", "benefits", "precautions",
          "difficulty_level", "review_status", "published_at"
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        ON CONFLICT ("slug") DO UPDATE
          SET "category_id" = EXCLUDED."category_id",
              "name_vi" = EXCLUDED."name_vi",
              "sanskrit_name" = EXCLUDED."sanskrit_name",
              "description" = EXCLUDED."description",
              "instructions" = EXCLUDED."instructions",
              "benefits" = EXCLUDED."benefits",
              "precautions" = EXCLUDED."precautions",
              "difficulty_level" = EXCLUDED."difficulty_level"
        RETURNING "id";
        `,
        [
          categoryId,
          pose.nameVi,
          pose.sanskritName,
          pose.slug,
          pose.description,
          pose.instructions,
          pose.benefits,
          pose.precautions,
          pose.difficulty,
          pose.reviewStatus,
          pose.reviewStatus === 'APPROVED' ? new Date() : null,
        ],
      );

      for (const styleSlug of pose.styleSlugs) {
        const styleId = styleIdBySlug.get(styleSlug);
        if (styleId) {
          await AppDataSource.query(
            `
            INSERT INTO "pose_styles" ("pose_id", "style_id")
            VALUES ($1, $2)
            ON CONFLICT DO NOTHING;
            `,
            [poseRow.id, styleId],
          );
        }
      }
    }

    // 5. Seed 3 Learning Programs (2 APPROVED + 1 PENDING) & 5 APPROVED Lessons
    const poseRows: Array<{ id: string; slug: string }> = await AppDataSource.query(
      `SELECT "id", "slug" FROM "yoga_poses";`,
    );
    const poseIdBySlug = new Map(poseRows.map((r) => [r.slug, r.id]));

    const seedPrograms = [
      {
        slug: '7-ngay-lam-quen-yoga-cho-nguoi-moi',
        title: '7 ngày làm quen Yoga cho người mới',
        summary: 'Lộ trình dịu nhẹ 15–20 phút mỗi ngày giúp xây dựng nền tảng hơi thở và tư thế an toàn.',
        description:
          'Chương trình dành riêng cho người mới bắt đầu chưa từng tập Yoga. Bạn sẽ lần lượt làm quen với tư thế đứng nền tảng, chuỗi làm ấm cột sống và kỹ thuật thư giãn sâu.',
        difficulty: 'BEGINNER',
        goalType: 'flexibility',
        estimatedDays: 7,
        reviewStatus: 'APPROVED',
      },
      {
        slug: 'thu-gian-vai-gay-va-giac-ngu-sau',
        title: 'Thư giãn vai gáy & giấc ngủ sâu',
        summary: 'Chuỗi bài phục hồi buổi tối giúp thả lỏng cổ vai gáy sau giờ làm việc văn phòng.',
        description:
          'Kết hợp Hatha nhẹ nhàng, Yin Yoga và Yoga Phục Hồi giúp giải tỏa áp lực vùng vai, thắt lưng và đưa cơ thể vào trạng thái dễ đi vào giấc ngủ.',
        difficulty: 'BEGINNER',
        goalType: 'better_sleep',
        estimatedDays: 5,
        reviewStatus: 'APPROVED',
      },
      {
        slug: 'thu-thach-vinyasa-14-ngay',
        title: 'Thử thách Vinyasa 14 ngày',
        summary: 'Chuỗi Vinyasa năng động tăng sức bền và kiểm soát hơi thở (đang chờ duyệt).',
        description: 'Chương trình mẫu ở trạng thái PENDING để kiểm chứng quy trình duyệt nội dung.',
        difficulty: 'INTERMEDIATE',
        goalType: 'strength',
        estimatedDays: 14,
        reviewStatus: 'PENDING',
      },
    ];

    const programIdBySlug = new Map<string, string>();
    for (const prog of seedPrograms) {
      const [row] = await AppDataSource.query(
        `
        INSERT INTO "learning_programs" (
          "title", "slug", "summary", "description",
          "difficulty_level", "goal_type", "estimated_days",
          "review_status", "published_at"
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT ("slug") DO UPDATE
          SET "title" = EXCLUDED."title",
              "summary" = EXCLUDED."summary",
              "description" = EXCLUDED."description",
              "difficulty_level" = EXCLUDED."difficulty_level",
              "goal_type" = EXCLUDED."goal_type",
              "estimated_days" = EXCLUDED."estimated_days"
        RETURNING "id";
        `,
        [
          prog.title,
          prog.slug,
          prog.summary,
          prog.description,
          prog.difficulty,
          prog.goalType,
          prog.estimatedDays,
          prog.reviewStatus,
          prog.reviewStatus === 'APPROVED' ? new Date() : null,
        ],
      );
      programIdBySlug.set(prog.slug, row.id);
    }

    const seedLessons = [
      {
        programSlug: '7-ngay-lam-quen-yoga-cho-nguoi-moi',
        sequenceNo: 1,
        title: 'Bài 1: Nền tảng hơi thở & Tư thế Trái Núi',
        summary: 'Làm quen với nhịp thở bụng và cách căn chỉnh trục cột sống cơ bản.',
        content:
          'Bắt đầu bằng 3 phút ngồi hít thở sâu, sau đó thực hành Tư thế Trái Núi, Con Mèo - Con Bò và kết thúc ở Tư thế Em Bé.',
        videoProvider: 'YOUTUBE',
        videoUrl: 'https://www.youtube.com/watch?v=v7AYKMP6rOE',
        durationMinutes: 15,
        difficulty: 'BEGINNER',
        poses: [
          { slug: 'tu-the-trai-nui-tadasana', holdSeconds: 45 },
          { slug: 'tu-the-meo-bo-marjaryasana-bitilasana', holdSeconds: 60 },
          { slug: 'tu-the-em-be-balasana', holdSeconds: 60 },
        ],
      },
      {
        programSlug: '7-ngay-lam-quen-yoga-cho-nguoi-moi',
        sequenceNo: 2,
        title: 'Bài 2: Kéo giãn toàn thân nhẹ nhàng',
        summary: 'Làm mềm gân kheo, mở vai và tăng sự dẻo dai cho lưng.',
        content:
          'Khởi động khớp cổ tay, thực hiện Chó Úp Mặt với gối hơi chùng, chuyển sang Rắn Hổ Mang nhẹ và nghỉ ở Em Bé.',
        videoProvider: 'YOUTUBE',
        videoUrl: 'https://www.youtube.com/watch?v=4pKly2JojMw',
        durationMinutes: 20,
        difficulty: 'BEGINNER',
        poses: [
          { slug: 'tu-the-cho-up-mat-adho-mukha-svanasana', holdSeconds: 45 },
          { slug: 'tu-the-ran-ho-mang-bhujangasana', holdSeconds: 30 },
          { slug: 'tu-the-em-be-balasana', holdSeconds: 60 },
        ],
      },
      {
        programSlug: '7-ngay-lam-quen-yoga-cho-nguoi-moi',
        sequenceNo: 3,
        title: 'Bài 3: Vững chãi cùng Chiến Binh & Cái Cây',
        summary: 'Tăng sức mạnh đôi chân và khả năng tập trung thăng bằng.',
        content:
          'Thực hành chuỗi đứng cơ bản gồm Chiến Binh I, Chiến Binh II và Tư thế Cái Cây, kết thúc bằng Savasana.',
        videoProvider: 'YOUTUBE',
        videoUrl: 'https://www.youtube.com/watch?v=oBu-pQG6sTY',
        durationMinutes: 20,
        difficulty: 'BASIC',
        poses: [
          { slug: 'tu-the-chien-binh-1-virabhadrasana-i', holdSeconds: 30 },
          { slug: 'tu-the-chien-binh-2-virabhadrasana-ii', holdSeconds: 30 },
          { slug: 'tu-the-cai-cay-vrikshasana', holdSeconds: 30 },
          { slug: 'tu-the-xac-chet-savasana', holdSeconds: 180 },
        ],
      },
      {
        programSlug: 'thu-gian-vai-gay-va-giac-ngu-sau',
        sequenceNo: 1,
        title: 'Bài 1: Giải tỏa căng cứng cổ vai gáy',
        summary: 'Các chuyển động chậm giúp thả lỏng lưng trên và vai sau 8 giờ làm việc.',
        content:
          'Thực hiện Con Mèo - Con Bò chậm rãi theo hơi thở, mở hông nhẹ với Cánh Bướm và thư giãn ở Tư thế Em Bé.',
        videoProvider: 'YOUTUBE',
        videoUrl: 'https://www.youtube.com/watch?v=SedzswEwpPw',
        durationMinutes: 15,
        difficulty: 'BEGINNER',
        poses: [
          { slug: 'tu-the-meo-bo-marjaryasana-bitilasana', holdSeconds: 60 },
          { slug: 'tu-the-canh-buom-baddha-konasana', holdSeconds: 90 },
          { slug: 'tu-the-em-be-balasana', holdSeconds: 90 },
        ],
      },
      {
        programSlug: 'thu-gian-vai-gay-va-giac-ngu-sau',
        sequenceNo: 2,
        title: 'Bài 2: Phục hồi buổi tối trước khi ngủ',
        summary: 'Kéo giãn dịu nhẹ vùng thắt lưng và điều hòa nhịp thở sâu.',
        content:
          'Thực hiện Tư thế Cây Cầu chậm rãi, ngồi gập người nhẹ với gối chùng và thư giãn sâu 5 phút trong Savasana.',
        videoProvider: 'YOUTUBE',
        videoUrl: 'https://www.youtube.com/watch?v=BiWDsfZ3zbo',
        durationMinutes: 15,
        difficulty: 'BEGINNER',
        poses: [
          { slug: 'tu-the-cay-cau-setu-bandhasana', holdSeconds: 45 },
          { slug: 'tu-the-ngoi-gap-nguoi-paschimottanasana', holdSeconds: 60 },
          { slug: 'tu-the-xac-chet-savasana', holdSeconds: 300 },
        ],
      },
    ];

    for (const item of seedLessons) {
      const programId = programIdBySlug.get(item.programSlug);
      if (!programId) continue;

      const existingLessons: Array<{ id: string }> = await AppDataSource.query(
        `SELECT "id" FROM "lessons" WHERE "title" = $1 LIMIT 1;`,
        [item.title],
      );

      let lessonId: string;
      if (existingLessons.length > 0) {
        lessonId = existingLessons[0].id;
      } else {
        const [inserted] = await AppDataSource.query(
          `
          INSERT INTO "lessons" (
            "title", "summary", "content",
            "video_provider", "video_url",
            "duration_minutes", "difficulty_level", "review_status"
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, 'APPROVED')
          RETURNING "id";
          `,
          [
            item.title,
            item.summary,
            item.content,
            item.videoProvider,
            item.videoUrl,
            item.durationMinutes,
            item.difficulty,
          ],
        );
        lessonId = inserted.id;
      }

      await AppDataSource.query(
        `
        INSERT INTO "program_lessons" ("program_id", "lesson_id", "sequence_no", "is_required")
        VALUES ($1, $2, $3, TRUE)
        ON CONFLICT ("program_id", "lesson_id") DO NOTHING;
        `,
        [programId, lessonId, item.sequenceNo],
      );

      for (let i = 0; i < item.poses.length; i++) {
        const poseId = poseIdBySlug.get(item.poses[i].slug);
        if (!poseId) continue;
        await AppDataSource.query(
          `
          INSERT INTO "lesson_poses" ("lesson_id", "pose_id", "sequence_no", "hold_seconds")
          VALUES ($1, $2, $3, $4)
          ON CONFLICT ("lesson_id", "pose_id") DO NOTHING;
          `,
          [lessonId, poseId, i + 1, item.poses[i].holdSeconds],
        );
      }
    }

    // 6. Seed 1 Verified Sample Teacher & 2 Sample Studios (1 VERIFIED + 1 PENDING)
    let teacherUserId: string;
    const existingTeacherUsers: Array<{ id: string }> = await AppDataSource.query(
      `SELECT "id" FROM "users" WHERE LOWER("username") = 'co_minh_tam' AND "deleted_at" IS NULL LIMIT 1;`,
    );
    if (existingTeacherUsers.length > 0) {
      teacherUserId = existingTeacherUsers[0].id;
    } else {
      const [insertedUser] = await AppDataSource.query(
        `
        INSERT INTO "users" ("username", "display_name", "status", "country_code", "language", "timezone")
        VALUES ('co_minh_tam', 'Cô Minh Tâm', 'ACTIVE', 'VN', 'vi', 'Asia/Ho_Chi_Minh')
        RETURNING "id";
        `,
      );
      teacherUserId = insertedUser.id;
    }

    await AppDataSource.query(
      `
      INSERT INTO "user_profiles" ("user_id", "bio", "city", "country_code", "experience_level")
      VALUES ($1, 'Giáo viên Hatha & Yin Yoga, đồng hành cùng người mới bắt đầu.', 'TP. Hồ Chí Minh', 'VN', 'ADVANCED')
      ON CONFLICT ("user_id") DO NOTHING;
      `,
      [teacherUserId],
    );

    const roleRows: Array<{ id: string; name: string }> = await AppDataSource.query(
      `SELECT "id", "name" FROM "roles" WHERE "name" IN ('USER', 'TEACHER', 'STUDIO_OWNER');`,
    );
    for (const r of roleRows) {
      await AppDataSource.query(
        `
        INSERT INTO "user_roles" ("user_id", "role_id")
        VALUES ($1, $2)
        ON CONFLICT ("user_id", "role_id") DO NOTHING;
        `,
        [teacherUserId, r.id],
      );
    }

    const [teacherProfileRow] = await AppDataSource.query(
      `
      INSERT INTO "teacher_profiles" ("user_id", "introduction", "experience_years", "teaching_languages", "verification_status")
      VALUES (
        $1,
        'Hơn 6 năm hướng dẫn Hatha Yoga và Yoga Phục Hồi cho người mới, chú trọng căn chỉnh an toàn và hơi thở tự nhiên.',
        6,
        '["vi", "en"]'::jsonb,
        'VERIFIED'
      )
      ON CONFLICT ("user_id") DO UPDATE
        SET "introduction" = EXCLUDED."introduction",
            "experience_years" = EXCLUDED."experience_years",
            "verification_status" = 'VERIFIED'
      RETURNING "id";
      `,
      [teacherUserId],
    );

    const existingCerts: Array<{ id: string }> = await AppDataSource.query(
      `SELECT "id" FROM "teacher_certificates" WHERE "teacher_id" = $1 AND "certificate_name" = 'RYT 200 Yoga Alliance' LIMIT 1;`,
      [teacherProfileRow.id],
    );
    if (existingCerts.length === 0) {
      await AppDataSource.query(
        `
        INSERT INTO "teacher_certificates" (
          "teacher_id", "certificate_name", "issuing_organization",
          "issue_date", "document_storage_key", "verification_status", "reviewed_at"
        )
        VALUES ($1, 'RYT 200 Yoga Alliance', 'Yoga Alliance International', '2021-06-01', 'uploads/certificate/seed/ryt200.webp', 'VERIFIED', NOW());
        `,
        [teacherProfileRow.id],
      );
    }

    const seedStudios = [
      {
        name: 'An Nhiên Yoga Studio',
        description: 'Không gian luyện tập yên tĩnh, nhiều ánh sáng tự nhiên dành cho Hatha và Yoga Phục Hồi.',
        address: '123 Nguyễn Đình Chiểu, Quận 3',
        city: 'TP. Hồ Chí Minh',
        phone: '0901234567',
        status: 'VERIFIED',
      },
      {
        name: 'Sen Vàng Yoga - Chờ duyệt',
        description: 'Hồ sơ phòng tập mẫu ở trạng thái PENDING để kiểm chứng quy trình xác minh.',
        address: '45 Xuân Diệu, Tây Hồ',
        city: 'Hà Nội',
        phone: '0909876543',
        status: 'PENDING',
      },
    ];

    for (const s of seedStudios) {
      const existingStudios: Array<{ id: string }> = await AppDataSource.query(
        `SELECT "id" FROM "studios" WHERE "name" = $1 LIMIT 1;`,
        [s.name],
      );
      let studioId: string;
      if (existingStudios.length > 0) {
        studioId = existingStudios[0].id;
      } else {
        const [insertedStudio] = await AppDataSource.query(
          `
          INSERT INTO "studios" (
            "owner_user_id", "name", "description", "address", "city", "country_code", "phone", "status"
          )
          VALUES ($1, $2, $3, $4, $5, 'VN', $6, $7)
          RETURNING "id";
          `,
          [teacherUserId, s.name, s.description, s.address, s.city, s.phone, s.status],
        );
        studioId = insertedStudio.id;
      }

      if (s.status === 'VERIFIED') {
        await AppDataSource.query(
          `
          INSERT INTO "studio_teachers" ("studio_id", "teacher_user_id", "status")
          VALUES ($1, $2, 'ACTIVE')
          ON CONFLICT ("studio_id", "teacher_user_id") DO NOTHING;
          `,
          [studioId, teacherUserId],
        );
      }
    }

    console.log(
      `Seed completed successfully (${roles.length} roles, ${categories.length} categories, ${styles.length} styles, ${samplePoses.length} poses, ${seedPrograms.length} programs, ${seedLessons.length} lessons, 1 teacher, ${seedStudios.length} studios).`,
    );
  } finally {
    await AppDataSource.destroy();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
