import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomBytes } from 'node:crypto';
import { CertificateStatus } from '../../common/constants';
import { BizException, BizCode } from '../../common/responses/biz.exception';
import { hmac } from '../../common/utils/crypto';
import { certificateCode } from '../../common/utils/id';
import { UsersService } from '../users/users.service';
import { Certificate } from './entities/certificate.entity';

export interface IssueCertificateDto {
  institutionId: number;
  traineeName: string;
  traineePhone: string;
  score: number;
  issuedAt: string;
  skills?: string[];
}

export interface IssueBatchDto {
  institutionId: number;
  skills: string[];
  count: number;
  score?: number;
  issuedAt?: string;
  traineeName?: string;
  traineePhone?: string;
}

export interface CertificateQuery {
  institutionId?: number;
  batchNo?: string;
  status?: CertificateStatus;
  limit?: number;
}

@Injectable()
export class TrainingService {
  constructor(
    @InjectRepository(Certificate) private readonly certificates: Repository<Certificate>,
    private readonly config: ConfigService,
    private readonly users: UsersService,
  ) {}

  /** 技能归一化：去空白、去重，空值直接拒绝。 */
  private normalizeSkills(skills: string[] | undefined): string[] {
    return Array.from(new Set((skills ?? []).map((s) => String(s ?? '').trim()).filter(Boolean)));
  }

  /** 授权工种必须是后台启用的服务分类，防止机构发出平台不认的证书。 */
  private async assertSkillsAllowed(skills: string[]) {
    const allowed = new Set((await this.users.serviceTypes()).map((item) => item.key));
    const unknown = skills.filter((skill) => !allowed.has(skill));
    if (unknown.length) {
      throw new BizException(`工种未开放或已停用：${unknown.join('、')}，请先在后台启用对应服务分类`);
    }
  }

  /** 培训机构录入成绩发证（≥60 分）；同一学员+机构只发一张。 */
  async issue(dto: IssueCertificateDto) {
    if (dto.score < 60) {
      throw new BizException(`考核未通过（${dto.score} 分），低于 60 分不予发证`, BizCode.CERT_INVALID);
    }
    const skills = this.normalizeSkills(dto.skills);
    if (!skills.length) throw new BizException('请选择证书认可的培训工种');
    await this.assertSkillsAllowed(skills);

    const phoneHash = hmac(dto.traineePhone, this.config.get<string>('auth.jwtSecret'));
    const exists = await this.certificates.findOne({
      where: { traineePhoneHash: phoneHash, institutionId: dto.institutionId },
    });
    if (exists) return { code: exists.code, reused: true };

    const cert = this.certificates.create({
      code: certificateCode(),
      batchNo: null,
      institutionId: dto.institutionId,
      traineeName: dto.traineeName,
      traineePhoneHash: phoneHash,
      score: dto.score.toFixed(2),
      issuedAt: dto.issuedAt,
      skills,
      status: CertificateStatus.ISSUED,
    });
    await this.certificates.save(cert);
    return { code: cert.code, reused: false };
  }

  /**
   * 批量发证：按工种一次生成 N 个唯一码，可指定学员实名信息（实名码）或留空分发（通用码）。
   * 通用码在注册时由师傅手机号完成绑定，仍是一码一人。
   */
  async issueBatch(dto: IssueBatchDto) {
    const skills = this.normalizeSkills(dto.skills);
    if (!skills.length) throw new BizException('请选择证书认可的培训工种');
    await this.assertSkillsAllowed(skills);

    const count = Number(dto.count);
    if (!Number.isInteger(count) || count < 1 || count > 200) {
      throw new BizException('批量数量须为 1-200 之间的整数');
    }

    const batchNo = `B${Date.now().toString(36).toUpperCase()}${randomBytes(2).toString('hex').toUpperCase()}`;
    const phoneHash = dto.traineePhone
      ? hmac(dto.traineePhone, this.config.get<string>('auth.jwtSecret'))
      : null;
    const issuedAt = dto.issuedAt || new Date().toISOString().slice(0, 10);
    const score = dto.score != null ? Number(dto.score).toFixed(2) : '100.00';

    const codes: string[] = [];
    for (let i = 0; i < count; i += 1) {
      let code = certificateCode();
      // 随机码碰撞时重试，绝不写重复码（唯一索引是最后防线，不是生成策略）
      while (await this.certificates.findOne({ where: { code } })) code = certificateCode();
      const cert = this.certificates.create({
        code,
        batchNo,
        institutionId: dto.institutionId,
        traineeName: dto.traineeName ?? '',
        traineePhoneHash: phoneHash,
        score,
        issuedAt,
        skills,
        status: CertificateStatus.ISSUED,
      });
      await this.certificates.save(cert);
      codes.push(code);
    }
    return { batchNo, count: codes.length, codes, skills };
  }

  /** 注册前校验：码/状态/手机号绑定，并回传证书认可工种供师傅认证使用。 */
  async verifyForRegistration(code: string, phone: string) {
    const cert = await this.certificates.findOne({ where: { code: code.trim().toUpperCase() } });
    if (!cert) throw new BizException('结业证书码不存在，请联系培训机构', BizCode.CERT_INVALID);
    if (cert.status === CertificateStatus.REVOKED) {
      throw new BizException('该结业证书已作废', BizCode.CERT_INVALID);
    }
    if (cert.status === CertificateStatus.VERIFIED) {
      throw new BizException('该结业证书已被核销，不能重复注册', BizCode.CERT_USED);
    }
    const phoneHash = hmac(phone, this.config.get<string>('auth.jwtSecret'));
    if (cert.traineePhoneHash && cert.traineePhoneHash !== phoneHash) {
      throw new BizException('证书绑定的手机号与当前账号不一致', BizCode.CERT_INVALID);
    }
    return {
      code: cert.code,
      traineeName: cert.traineeName,
      score: Number(cert.score),
      issuedAt: cert.issuedAt,
      skills: cert.skills ?? [],
    };
  }

  /** 按码取证书（师傅改技能时校验授权范围用）。 */
  async certificateByCode(code: string) {
    return this.certificates.findOne({ where: { code } });
  }

  /** 某师傅名下所有已核销证书认可技能的并集：追加授权后的最终可接单工种。 */
  async skillsOfWorker(workerId: number): Promise<string[]> {
    const certs = await this.certificates.find({
      where: { verifiedWorkerId: workerId, status: CertificateStatus.VERIFIED },
    });
    return Array.from(new Set(certs.flatMap((cert) => cert.skills ?? [])));
  }

  /** 核销：注册成功后一码一人。 */
  async consume(code: string, workerId: number) {
    const cert = await this.certificates.findOne({ where: { code } });
    if (!cert || cert.status !== CertificateStatus.ISSUED) {
      throw new BizException('证书无效或已核销', BizCode.CERT_INVALID);
    }
    cert.status = CertificateStatus.VERIFIED;
    cert.verifiedWorkerId = workerId;
    cert.verifiedAt = new Date();
    await this.certificates.save(cert);
    return { consumed: true };
  }

  /** 作废未核销证书；已核销的持证师傅不受影响，避免误撤在岗资格。 */
  async revoke(id: number, institutionId?: number) {
    const cert = await this.certificates.findOne({ where: { id } });
    if (!cert) throw new BizException('证书不存在', BizCode.NOT_FOUND);
    if (institutionId != null && cert.institutionId !== institutionId) {
      throw new BizException('只能作废本机构发放的证书', BizCode.FORBIDDEN);
    }
    if (cert.status === CertificateStatus.VERIFIED) {
      throw new BizException('已核销证书不能作废，如需撤销请先停用师傅账号');
    }
    if (cert.status === CertificateStatus.REVOKED) return { id, revoked: false };
    cert.status = CertificateStatus.REVOKED;
    await this.certificates.save(cert);
    return { id, revoked: true };
  }

  /** 机构视角：本机构发放的证书。 */
  async listByInstitution(institutionId: number) {
    return this.certificates.find({
      where: { institutionId },
      order: { createdAt: 'DESC' },
      take: 500,
    });
  }

  /** 运营视角：可按机构/批次/状态筛选。 */
  async adminList(query: CertificateQuery) {
    const where: Record<string, unknown> = {};
    if (query.institutionId) where.institutionId = query.institutionId;
    if (query.batchNo) where.batchNo = query.batchNo;
    if (query.status != null) where.status = query.status;
    return this.certificates.find({
      where,
      order: { createdAt: 'DESC' },
      take: Math.min(Math.max(Number(query.limit) || 200, 1), 500),
    });
  }
}
