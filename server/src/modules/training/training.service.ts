import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CertificateStatus } from '../../common/constants';
import { BizException, BizCode } from '../../common/responses/biz.exception';
import { hmac } from '../../common/utils/crypto';
import { certificateCode } from '../../common/utils/id';
import { ConfigService } from '@nestjs/config';
import { Certificate } from './entities/certificate.entity';

export interface IssueCertificateDto {
  institutionId: number;
  traineeName: string;
  traineePhone: string;
  score: number;
  issuedAt: string;
}

@Injectable()
export class TrainingService {
  constructor(
    @InjectRepository(Certificate) private readonly certificates: Repository<Certificate>,
    private readonly config: ConfigService,
  ) {}

  /** 培训机构录入成绩，及格才发证；同一学员+机构只发一张（幂等）。 */
  async issue(dto: IssueCertificateDto) {
    if (dto.score < 60) {
      throw new BizException(`考核未通过（${dto.score} 分），低于 60 分不予发证`, BizCode.CERT_INVALID);
    }
    const phoneHash = hmac(dto.traineePhone, this.config.get<string>('auth.jwtSecret'));
    const exists = await this.certificates.findOne({
      where: { traineePhoneHash: phoneHash, institutionId: dto.institutionId },
    });
    if (exists) return { code: exists.code, reused: true };

    const cert = this.certificates.create({
      code: certificateCode(),
      institutionId: dto.institutionId,
      traineeName: dto.traineeName,
      traineePhoneHash: phoneHash,
      score: dto.score.toFixed(2),
      issuedAt: dto.issuedAt,
      status: CertificateStatus.ISSUED,
    });
    await this.certificates.save(cert);
    return { code: cert.code, reused: false };
  }

  /** 师傅注册时校验证书：码不存在/已核销/作废都拒绝激活接单权限。 */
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
    };
  }

  /** 核销：注册成功后将证书与师傅档案绑定，一码一人。 */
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

  async listByInstitution(institutionId: number) {
    return this.certificates.find({
      where: { institutionId },
      order: { createdAt: 'DESC' },
    });
  }
}
