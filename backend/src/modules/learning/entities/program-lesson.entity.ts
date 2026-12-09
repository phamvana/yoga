import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { LearningProgram } from './learning-program.entity';
import { Lesson } from './lesson.entity';

@Entity({ name: 'program_lessons' })
export class ProgramLesson {
  @PrimaryColumn({ name: 'program_id', type: 'uuid' })
  programId: string;

  @PrimaryColumn({ name: 'lesson_id', type: 'uuid' })
  lessonId: string;

  @Column({ name: 'sequence_no', type: 'int' })
  sequenceNo: number;

  @Column({ name: 'is_required', type: 'boolean', default: true })
  isRequired: boolean;

  @ManyToOne(() => LearningProgram, (p) => p.programLessons, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'program_id' })
  program: LearningProgram;

  @ManyToOne(() => Lesson, (l) => l.programLessons, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lesson_id' })
  lesson: Lesson;
}
